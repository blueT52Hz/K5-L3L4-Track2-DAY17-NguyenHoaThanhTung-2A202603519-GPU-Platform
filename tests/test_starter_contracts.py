"""Regression checks for starter infrastructure; no student solutions or GPU needed."""
from __future__ import annotations

import contextlib
import io
import json
import subprocess
import tempfile
import unittest
from argparse import Namespace
from pathlib import Path
from unittest.mock import patch

import yaml

from lab.s3 import check
from src import cli


class MatrixWorkersTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.predictions = Path(self.temp.name) / "predictions.yaml"

    def write_count(self, count):
        self.predictions.write_text(yaml.safe_dump({"n_workers": count}), encoding="utf-8")

    def test_matrix_uses_the_predicted_count(self):
        self.write_count(3)
        self.assertEqual(cli._matrix_workers(self.predictions, None), 3)
        self.assertEqual(cli._matrix_workers(self.predictions, 3), 3)

    def test_mismatched_cli_count_is_rejected_before_measuring(self):
        self.write_count(3)
        with self.assertRaisesRegex(SystemExit, "differs from the prediction"):
            cli._matrix_workers(self.predictions, 4)

    def test_placeholder_and_non_integer_counts_are_rejected(self):
        for count in [0, -1, True, "4", 2.5, None]:
            with self.subTest(count=count):
                self.write_count(count)
                with self.assertRaisesRegex(SystemExit, "positive integer"):
                    cli._matrix_workers(self.predictions, None)

    def test_bad_yaml_is_reported(self):
        for text in ["n_workers: [", "- 4", ""]:
            with self.subTest(text=text):
                self.predictions.write_text(text, encoding="utf-8")
                with self.assertRaises(SystemExit):
                    cli._matrix_workers(self.predictions, None)

    def test_matrix_rejects_mismatch_before_starting_io_or_tasks(self):
        submission = Path(self.temp.name)
        (submission / "s2").mkdir()
        (submission / "s2" / "predictions.yaml").write_text("n_workers: 3\n", encoding="utf-8")
        with (
            patch.object(cli, "SUBMISSION", submission),
            patch("lab.s2.measure.IOServer") as server,
            patch("lab.s2.measure.time_one") as measure,
        ):
            with self.assertRaisesRegex(SystemExit, "differs from the prediction"):
                cli.cmd_s2(Namespace(what="matrix", n=4))
        server.assert_not_called()
        measure.assert_not_called()


class ManifestTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.s3 = self.root / "submission" / "s3"
        self.manifests = self.s3 / "manifests"
        self.manifests.mkdir(parents=True)
        (self.s3 / "design.yaml").write_text("{}", encoding="utf-8")
        self.patch_s3 = patch.object(check, "S3", self.s3)
        self.patch_results = patch.object(check, "RESULTS", self.root / "results")
        self.patch_s3.start()
        self.patch_results.start()
        self.addCleanup(self.patch_s3.stop)
        self.addCleanup(self.patch_results.stop)

    def add_manifest(self, name, text="apiVersion: v1\nkind: Service\n"):
        (self.manifests / name).write_text(text, encoding="utf-8")

    def test_file_count_boundaries(self):
        for count in range(7):
            with self.subTest(count=count):
                for path in self.manifests.iterdir():
                    path.unlink()
                for i in range(count):
                    self.add_manifest(f"{i}.yaml")
                result = next(ok for name, ok, _ in check.evaluate() if name == "2–4 manifest files")
                self.assertEqual(result, 2 <= count <= 4)

    def test_two_multidocument_files_count_as_two_files(self):
        resource = "apiVersion: v1\nkind: Service\n"
        self.add_manifest("one.yaml", "---\n".join([resource] * 4))
        self.add_manifest("two.yml", resource)
        self.add_manifest("ignored.txt", resource)
        result = next(ok for name, ok, _ in check.evaluate() if name == "2–4 manifest files")
        self.assertTrue(result)

    def test_empty_scalar_list_and_invalid_yaml_report_failure_without_crashing(self):
        for text in ["", "42", "- item", "kind: ["]:
            with self.subTest(text=text):
                self.add_manifest("broken.yaml", text)
                results = check.evaluate()
                self.assertTrue(any("broken.yaml" in name and not ok for name, ok, _ in results))


class GradingStatusTests(unittest.TestCase):
    def test_uncalibrated_gpu_score_is_labelled(self):
        with patch("grader.thresholds.GPU_THRESHOLDS_CALIBRATED", False), patch("grader.evaluate.main") as grade:
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                cli.cmd_grade(None)
        self.assertIn("not calibrated for official grading", output.getvalue())
        grade.assert_called_once_with()


class NotebookSetupTests(unittest.TestCase):
    def setUp(self):
        notebook = Path(__file__).resolve().parents[1] / "notebooks" / "s1_colab.ipynb"
        self.source = json.loads(notebook.read_text(encoding="utf-8"))["cells"][1]["source"]
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.workdir = Path(self.temp.name) / "notebook-repo"

    def test_clone_failure_stops_before_environment_check(self):
        with (
            patch("pathlib.Path", return_value=self.workdir),
            patch("subprocess.run", side_effect=subprocess.CalledProcessError(128, "git clone")) as run,
            patch("subprocess.check_output") as output,
            patch("os.chdir") as chdir,
        ):
            with self.assertRaises(subprocess.CalledProcessError):
                exec(compile(self.source, "notebook_setup", "exec"), {})
        run.assert_called_once()
        self.assertTrue(run.call_args.kwargs["check"])
        output.assert_not_called()
        chdir.assert_not_called()

    def test_existing_wrong_branch_is_preserved_and_reported(self):
        self.workdir.mkdir()
        with (
            patch("pathlib.Path", return_value=self.workdir),
            patch("subprocess.run") as run,
            patch("subprocess.check_output", side_effect=[
                "https://github.com/VinUni-AI20k/K5-L3L4-Track2-Day17-GPU-Platform\n",
                "different-branch\n",
            ]),
            patch("os.chdir") as chdir,
        ):
            with self.assertRaisesRegex(RuntimeError, "REPO_REF"):
                exec(compile(self.source, "notebook_setup", "exec"), {})
        run.assert_not_called()
        chdir.assert_not_called()


if __name__ == "__main__":
    unittest.main()

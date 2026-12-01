Put 2–4 Kubernetes manifest files here (`*.yaml` or `*.yml`) for the tier that matters most.
The checker counts files, not YAML documents. Each file must be non-empty and contain
resource mappings; multiple resources may be separated by `---` in one file.
The checker parses them: valid YAML, `nvidia.com/gpu` must be a whole number, and a serving
manifest must have a readinessProbe that only passes once the model is loaded.
No starter manifests on purpose — write them from the lecture, not from a template.

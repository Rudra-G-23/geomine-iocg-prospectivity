# Workflow definitions

See [the automation guide](../README.md) for triggers, verification scope and publication
behavior. All automatic jobs are read-only with respect to packages. Registry writes require
manual dispatch of `container.yml` with `publish=true`. GitHub Pages presentation delivery
is documented separately; it does not run the Python API or an LLM service.

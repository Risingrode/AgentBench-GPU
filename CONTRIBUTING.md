# Contributing evidence

A careful replication on one GPU is useful. A failed run with a clear explanation is useful too.

1. Read the [protocol](PROTOCOL.md) and record the commit, model revision, image, driver, GPU, region and rate source. Avoid mixing different software revisions in a comparison.
2. Run the offline checks. For hardware studies, obtain permission to use the device and set a budget before launching. Never include credentials in a submission.
3. Use a unique filename per attempt. Preserve failure reasons and record any changes to the protocol. Keep calibration separate from the measured runs.
4. Open a pull request with sanitized JSON, the generated CSV, a short interpretation and limitations. Remove account IDs, personal paths, private invoices and secrets. Include only material you can redistribute.
5. For code changes, include a regression test. Keep synthetic examples visibly labeled and separate from measurements.

Please discuss new experimental conditions in an issue before pooling them with the first study.

## Updating the interactive lab

Edit the source in `web/` and run `python3 web/build.py` from the repository root. The build copies the protocol and embeds the exact batch schedule from the Python worker. Commit both source and generated files. Use Node.js 22 with the Python test suite to check cross-runtime agreement. The standalone viewer has no network dependencies. Keep imported filenames and metadata out of analytics and render untrusted strings as text.

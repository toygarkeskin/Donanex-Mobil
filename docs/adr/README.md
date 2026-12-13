# Architecture decision records

Each record states one decision, what else was considered and how to check that
it still holds. Accepted records are not rewritten; a new record supersedes them.
Start from [0000-template.md](0000-template.md).

Records 0001 and 0003 describe decisions that were already visible in the code
when the record was written. Their "options considered" explain the trade-off
today; they are not a history of past discussions.

| # | Decision | Status |
|---|---|---|
| [0001](0001-token-storage-and-refresh.md) | Keep the refresh token in secure storage and refresh it single-flight | Accepted |
| [0002](0002-english-module-names-turkish-interface.md) | English module names, Turkish interface and local code | Accepted |
| [0003](0003-continuous-native-generation.md) | Do not commit the native projects | Accepted |
| [0004](0004-native-build-checks.md) | Compile Android and iOS in GitHub Actions without signing | Accepted |

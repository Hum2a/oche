# Testing strategy

| Layer       | Tool                      | Covers                                                                                                    |
| ----------- | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Unit        | Vitest                    | schemas (every field/error), score maths, adapters, middleware, WS (de)serialisation, DO with fake timers |
| Integration | Vitest + Neon test branch | real inserts/queries through the db layer                                                                 |
| **RLS**     | Vitest (`test:rls`)       | owner A cannot read/update/delete owner B's rows                                                          |
| Component   | Vitest + Testing Library  | Overview/History states, optimistic rollback                                                              |
| E2E         | Playwright                | load sessions, live score broadcast across tabs, history → video                                          |
| a11y        | Playwright + axe          | zero violations on both screens                                                                           |
| Visual      | Playwright                | screenshots across container widths + light/dark                                                          |

Coverage thresholds: db/shared/api ≥ 90%, web ≥ 80%. `npm run test:ci` runs the full chain. Everything deterministic.

# Leverage naming

One word per leverage concept, for code: identifiers, types, comments, test helpers and test ids. User-facing text
is not covered here.

## Concepts

Leverage goes through four gates. The result is a leveraged action, and later a leveraged position:

```
supported ──┐
            ├─► available ──► enabled ──► leveraged action ──► leveraged position
allowed ────┘   (the form      (the user    (through a zap)     (borrowed through a zap)
(allowlist)      shows it)      ticked it)
```

| Concept                                  | Word                                                                                          | Don't say                                   |
| ---------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------- |
| The contracts can do it                  | **supported** (`isLeverageSupported`, `isRepayFromCollateralSupported`)                       | has, can, configured                        |
| We allow it on this market               | **allowed** (`isLeverageAllowed`, `LEVERAGE_ALLOWLIST`)                                       | supported, config                           |
| The form shows the option right now      | **available** (`isLeverageAvailable`)                                                         | supported, shown                            |
| The checkbox value for this action       | **enabled** (`leverageEnabled`)                                                               | on/off, withLeverage                        |
| The position borrowed through a zap      | **leveraged** (`isZapLeveraged`)                                                              | a leverage ratio check                      |
| Multiplier values                        | **equityLeverage**, **collateralLeverage**; bare **leverage** only for the displayed value    | leverageValue, legacy leverage              |
| Create loan or borrow more through a zap | **leveraged borrow**, tagged by zap (`isZapV2Borrow`)                                         | leverage borrow                             |
| Repay by selling position collateral     | **repay from collateral**                                                                     | deleverage (except library names)           |
| The variant without a zap                | **unleveraged** (implementation tags); tests keep `normalStubs`                               | plain, simple, direct                       |
| The zap contracts                        | **ZapV0** (legacy mint), **deleverage zap** (legacy mint repay), **ZapV2**, **delegated zap** | V0, V1, Zap v2                              |
| Approving the delegated zap              | **controller approval**                                                                       | leverage delegation                         |
| The swap aggregator behind a zap         | **route provider**                                                                            | router (except the router API's own fields) |
| A past event that went through a zap     | **zap event**                                                                                 | leverage event                              |
| The leverage setting of a test run       | **LeverageMode**                                                                              | toggle                                      |

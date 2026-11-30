import { statSync } from 'node:fs'
import ts from 'typescript'

/** Casts and unary signs preserve literal values; regexes and interpolated templates are not magic values. */
const isMagicValue = node =>
  ['TSAsExpression', 'TSTypeAssertion', 'TSNonNullExpression', 'TSSatisfiesExpression'].includes(node.type)
    ? isMagicValue(node.expression)
    : (node.type === 'Literal' && !node.regex) ||
      (node.type === 'TemplateLiteral' && node.expressions.length === 0) ||
      (node.type === 'UnaryExpression' && ['+', '-'].includes(node.operator) && isMagicValue(node.argument))

const unionMembers = type => (type.isUnion() ? type.types : [type])

/** Allow declared string/number choices and enum members, including generic constraints, but not null or booleans. */
const isEnumArgument = (checker, type, argument) => {
  if (!type) return false
  const parameterType = checker.getNonNullableType(checker.getBaseConstraintOfType(type) ?? type)
  const argumentType = checker.getTypeAtLocation(argument)
  const members = unionMembers(parameterType).filter(
    member => member.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral | ts.TypeFlags.EnumLiteral),
  )
  return (
    !(argumentType.flags & ts.TypeFlags.Null) &&
    unionMembers(argumentType).every(argument => members.some(member => checker.isTypeAssignableTo(argument, member)))
  )
}

// Intentionally positional utilities, matched by their declaration file.
const positionalFunctions = {
  '/apps/main/src/dao/store/createGaugesSlice.ts': ['setStateByKey'],
  '/apps/main/src/dao/store/createProposalsSlice.ts': ['setStateByKey'],
  '/apps/main/src/dex/store/createDeployGaugeSlice.ts': ['deployGauge'],
  '/apps/main/src/dex/store/createPoolDepositSlice.ts': ['setStateByKey', 'setFormValues'],
  '/apps/main/src/dex/store/createPoolSwapSlice.ts': ['setStateByKey', 'setFormValues'],
  '/apps/main/src/dex/store/createPoolWithdrawSlice.ts': ['setStateByKey', 'setFormValues'],
  '/apps/main/src/dex/store/createQuickSwapSlice.ts': ['setStateByKey', 'setFormValues'],
  '/apps/main/src/dex/components/PagePool/Deposit/components/FieldsDeposit.tsx': ['updateFormValues'],
  '/apps/main/src/dex/components/PagePool/Deposit/components/FormDepositStake.tsx': ['updateFormValues'],
  '/apps/main/src/dex/components/PagePool/Deposit/components/LegacyFormDeposit.tsx': ['updateFormValues'],
  '/apps/main/src/dex/components/PagePool/Swap/index.tsx': ['updateFormValues'],
  '/apps/main/src/dex/components/PagePool/Withdraw/components/FormWithdraw.tsx': ['updateFormValues'],
  '/apps/main/src/dex/components/PageRouterSwap/index.tsx': ['updateFormValues'],
  '/packages/primitives/src/objects.utils.ts': ['assert', 'pick', 'notFalsy', 'range'],
  '/packages/primitives/src/number.utils.ts': ['formatNumber', 'getFractionDigitsOptions'],
  '/packages/primitives/src/date.utils.ts': ['formatDate', 'formatDateFromTimestamp'],
  '/packages/ui/src/lib/tokens.ts': ['formatToken'],
  '/packages/ui/src/lib/decimal.ts': [
    'decimalDiv',
    'decimalMinus',
    'decimalMultiply',
    'decimalMax',
    'decimalMin',
    'decimalSum',
    'decimalCompare',
    'decimalEqual',
    'decimalGreaterThan',
    'decimalRound',
  ],
  '/packages/ui/src/lib/logging.ts': ['log', 'logQuery', 'logMutation', 'logError', 'logSuccess'],
  '/packages/ui/src/lib/timers.ts': ['setTimeoutInterval'],
  '/packages/ui/src/features/errors/errors.util.ts': ['getErrorMessage'],
  '/packages/ui/src/features/forms/form.types.ts': ['isTouched'],
  '/packages/ui/src/features/forms/useForm.ts': ['isTouched'],
  '/packages/ui/src/features/forms/useFormValues.ts': ['isTouched'],
  '/packages/ui/src/features/layout/routes.ts': ['replaceNetworkInPath'],
  '/packages/ui/src/features/pool-list/cells/utils.ts': ['formatCellValue'],
  '/packages/ui/src/features/pools/liquidity-density/types.ts': ['solve'],
  '/packages/ui/src/features/sentry.ts': ['addBreadcrumb'],
  '/packages/ui/src/features/storage/useLocalStorage.ts': ['useLocalStorage', 'useDismissBanner'],
  '/packages/ui/src/features/tables/data-table.utils.ts': ['setColumnFilter'],
  '/packages/ui/src/features/tables/TableFiltersOverlay.tsx': ['testId'],
  '/packages/ui/src/features/themes/fonts.ts': ['fontStack'],
  '/packages/ui/src/features/toast/Toast/notify.ts': ['withPendingToast'],
  '/packages/ui/src/hooks/useResettableState.ts': ['useResettableState'],
  '/packages/ui/src/icons/IconGallery.stories.tsx': ['glob'],
  '/packages/evm-ui/src/features/candle-chart/hooks/useDexChartList.ts': ['combinations'],
  '/packages/evm-ui/src/features/candle-chart/query-utils.ts': ['createCandleChartQueryKey'],
  '/packages/evm-ui/src/hooks/useGlobalState.ts': ['useGlobalState'],
  '/packages/evm-ui/src/utils/index.ts': ['fromWei'],
  '/packages/evm-ui/src/utils/store.util.ts': ['setStateByKey'],
  '/packages/prices-api/tests/seeds.ts': ['randomItem', 'requireSeed'],
  '/tests/cypress/support/generators.ts': ['oneDecimal', 'oneInt', 'oneFloat', 'oneOf'],
  '/tests/cypress/support/e2e.ts': ['action'],
  '/tests/cypress/support/helpers/dex/withdraw.helpers.ts': ['checkPoolWithdrawDetail'],
  '/tests/cypress/support/helpers/llamalend/action-info.helpers.ts': [
    'getActionValue',
    'getActionInfo',
    'getActionDecimal',
    'getMetricValue',
  ],
  '/tests/cypress/support/helpers/llamalend/scrvusd.helpers.ts': ['checkMetricValue'],
  '/tests/cypress/support/helpers/llamalend/market-details.helpers.ts': ['shouldShowCanvas'],
  '/tests/cypress/support/helpers/stellar/withdraw.helpers.ts': ['checkWithdrawDetail'],
  '/tests/cypress/support/helpers/tabs.ts': ['clickTab'],
  '/tests/scripts/download-artifacts.ts': ['run', 'runStreaming'],
}

// TODO: Refactor these functions to named object arguments, then remove their exceptions.
const functionsToRefactor = {
  '/apps/main/src/dao/components/PageProposals/components/Proposal.tsx': ['truncateMetadata'],
  '/apps/main/src/dao/store/createProposalsSlice.ts': ['castVote'],
  '/apps/main/src/dex/features/manage-pool/validation/refuel.validation.ts': ['validateTokenAmount'],
  '/apps/main/src/dex/features/withdraw/withdraw.validation.ts': ['validateAmountPrecision', 'validateMaxAmount'],
  '/apps/main/src/dex/store/createPoolDepositSlice.ts': ['fetchEstGasApproval'],
  '/apps/main/src/dex/store/createPoolSwapSlice.ts': ['setStateByActiveKey'],
  '/apps/main/src/llamalend/collateral-yields.ts': ['getEstimatedNetBorrowApr'],
  '/apps/main/src/llamalend/features/bands-chart/chartOptions.ts': ['createNativeOracleLineSeries'],
  '/packages/api-server/src/cloudflare.ts': ['createCloudflareHandler'],
  '/packages/evm-ui/src/features/activity-table/ActivityTable.stories.tsx': [
    'generateLlammaTrades',
    'generateLlammaEvents',
  ],
  '/packages/evm-ui/src/features/candle-chart/utils.ts': ['clampPercentile'],
  '/packages/evm-ui/src/themes/stories/Tabs.stories.tsx': ['getOptionsWithIconsOnly'],
  '/packages/prices-api/src/dao/index.ts': ['getLockersTop'],
  '/packages/prices-api/src/proposal/index.ts': ['getProposals'],
  '/packages/prices-api/src/savings/index.ts': ['getEvents'],
  '/packages/prices-api/tests/seeds.ts': ['randomPage'],
  '/packages/ui/src/features/forms/slippage/slippage.utils.ts': ['slippage'],
  '/packages/ui/src/features/pools/liquidity-density/stableswap.ts': ['createStableSwapCurve'],
  '/packages/ui/src/features/pools/liquidity-density/twocrypto.ts': ['createTwoCryptoCurve'],
  '/packages/ui/src/features/storage/indexed-db.ts': ['createIndexedDBStore'],
  '/packages/ui/src/features/themes/components/mui-chip.ts': ['clickableChipColorStyle'],
  '/tests/cypress/support/helpers/dex-pool-list-mocks.ts': ['parseNumberParam'],
  '/tests/cypress/support/helpers/dex-pool-list-v2-mocks.ts': ['extraReward'],
  '/tests/cypress/support/helpers/llamalend/market-details.helpers.ts': ['withMarketFormDrawer'],
  '/tests/scripts/cleanup-tenderly-vnets.ts': ['question'],
}

// Standard positional APIs, matched only in TypeScript's default libraries.
const builtinPositionalFunctions = {
  'lib.es5.d.ts': ['max', 'min', 'parseInt', 'reduce', 'replace', 'slice', 'splice', 'stringify', 'substring'],
  'lib.es2015.core.d.ts': ['imul'],
  'lib.es2015.symbol.wellknown.d.ts': ['replace', 'split'],
  'lib.es2017.date.d.ts': ['UTC'],
  'lib.es2017.string.d.ts': ['padStart'],
  'lib.es2020.number.d.ts': ['toLocaleString'],
  'lib.es2021.string.d.ts': ['replaceAll'],
  'lib.dom.d.ts': ['addEventListener', 'append', 'error', 'info', 'open', 'setAttribute', 'warn'],
}

// Intentionally positional external APIs, matched by their declaration within node_modules.
const externalPositionalFunctions = {
  '@mui/material/SvgIcon/createSvgIcon.d.mts': ['createSvgIcon'],
  '@mui/system/colorManipulator/colorManipulator.d.mts': ['alpha'],
  '@sentry/core/build/types/exports.d.ts': ['setTag'],
  '@types/lodash/common/array.d.ts': ['chunk', 'uniqBy'],
  '@types/lodash/common/collection.d.ts': ['groupBy', 'keyBy', 'sortBy'],
  '@types/lodash/common/function.d.ts': ['debounce'],
  '@types/lodash/common/math.d.ts': ['maxBy', 'minBy', 'sumBy'],
  '@types/lodash/common/number.d.ts': ['clamp', 'random'],
  '@types/lodash/common/object.d.ts': ['pick'],
  '@types/node/path.d.ts': ['join', 'resolve'],
  '@types/node/web-globals/fetch.d.ts': ['fetch'],
  '@types/node/web-globals/timers.d.ts': ['setTimeout'],
  'bignumber.js/dist/bignumber.d.mts': ['max', 'min', 'sum'],
  'cypress/types/chai/index.d.ts': ['CloseTo', 'Equal', 'ExpectStatic', 'Property', 'within'],
  'cypress/types/cypress.d.ts': ['Chainer', 'click', 'contains', 'find', 'get', 'invoke', 'not', 'trigger'],
  'cypress/types/cypress-eventemitter.d.ts': ['on'],
  'cypress/types/lodash/common/number.d.ts': ['random'],
  'cypress/types/net-stubbing.d.ts': ['intercept', 'reply', 'wait'],
  'cypress/types/sinon-chai/index.d.ts': ['calledWithExactly'],
  'dayjs/index.d.ts': ['subtract'],
  'eventemitter2/eventemitter2.d.ts': ['on'],
  'fastify/types/reply.d.ts': ['header'],
  'fastify/types/route.d.ts': ['RouteShorthandMethod'],
  'pino/pino.d.ts': ['LogFn'],
  'vest/types/vest.d.cts': ['group', 'vestTest'],
  'viem/_types/utils/address/isAddressEqual.d.ts': ['isAddressEqual'],
  'viem/_types/utils/unit/formatUnits.d.ts': ['formatUnits'],
  'vitest/dist/index.d.ts': ['stubGlobal'],
}

// TODO: Review these calls for named wrappers or a justified permanent positional exception.
const externalFunctionsToReview = {
  '@curvefi/api/lib/index.d.ts': ['getUserBoosts'],
  '@curvefi/api/lib/pools/PoolTemplate.d.ts': ['getSeedAmounts'],
  '@curvefi/llamalend-api/lib/lendMarkets/interfaces/v2/loanV2.d.ts': ['tokensToShrink'],
  // TODO: Recognize the generic export-name constraint as a named choice.
  '@tanstack/react-router/dist/esm/lazyRouteComponent.d.ts': ['lazyRouteComponent'],
  'dayjs/index.d.ts': ['diff'],
  'lightweight-charts/dist/typings.d.ts': ['scrollToPosition'],
}

const positionalEntries = [...Object.entries(positionalFunctions), ...Object.entries(functionsToRefactor)]
const externalEntries = [...Object.entries(externalPositionalFunctions), ...Object.entries(externalFunctionsToReview)]

// Catch stale exception paths when the rule loads.
for (const [file] of positionalEntries)
  if (!statSync(new URL(`..${file}`, import.meta.url), { throwIfNoEntry: false })?.isFile())
    throw new Error(`local/no-magic-arguments: update or remove the missing exception file ${file}`)

// Match the declaration so aliases work without exempting unrelated functions with the same name.
const isPositionalFunction = (program, declaration) => {
  const source = declaration.getSourceFile()
  const sourcePath = source.fileName.replaceAll('\\', '/')
  // Arrow functions take their name from the enclosing variable or property.
  const name = ts.findAncestor(declaration, node => !!node.name)?.name.getText()
  if (program.isSourceFileDefaultLibrary(source))
    return builtinPositionalFunctions[sourcePath.split('/').at(-1)]?.includes(name)
  // Use the nearest node_modules directory so nested dependencies keep their own package identity.
  const modulePath = sourcePath.split('/node_modules/').at(-1)
  return (
    externalEntries.some(([path, names]) => modulePath === path && names.includes(name)) ||
    positionalEntries.some(([path, names]) => sourcePath.endsWith(path) && names.includes(name))
  )
}

/**
 * Forbids literal arguments to functions with multiple arguments, like `x(1, true)`.
 * Prefer named object properties for ambiguous parameters. Constants should name domain values,
 * not merely replace literals to bypass this rule.
 * Allows .cy/.spec/.test files, enum arguments, and explicitly listed positional APIs.
 * @type {eslint.Rule.Module}
 */
export const noMagicArgumentsRule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'Disallow magic values in calls to functions with multiple arguments' },
    messages: {
      magicArgument:
        'Use named object properties to explain literal arguments, e.g. `setEnabled({ target, enabled: true })`.',
    },
  },
  create: context => {
    if (/\.(?:cy|spec|test)\.tsx?$/.test(context.filename)) return {}

    const { program, esTreeNodeToTSNodeMap } = context.sourceCode.parserServices
    const checker = program.getTypeChecker()

    return {
      CallExpression: node => {
        if (node.arguments.length < 2 || !node.arguments.some(isMagicValue)) return

        const call = esTreeNodeToTSNodeMap.get(node)
        const signature = checker.getResolvedSignature(call)
        const declaration = signature?.declaration
        if (!declaration) return
        if (isPositionalFunction(program, declaration)) return

        // Preserve instantiated outer generics without inferring an enum from the literal being checked.
        // For example, inferring T from `1` in a generic call must not make T an allowed numeric choice.
        const declaredSignature = checker
          .getSignaturesOfType(checker.getTypeAtLocation(call.expression), ts.SignatureKind.Call)
          .find(candidate => candidate.declaration === declaration)
        node.arguments.forEach((argument, index) => {
          if (!isMagicValue(argument)) return
          const declaredType = declaredSignature?.getTypeParameterAtPosition(index)
          // Key and conditional types derive their choices from another parameter's type.
          const type =
            declaredType?.flags & (ts.TypeFlags.Index | ts.TypeFlags.IndexedAccess | ts.TypeFlags.Conditional)
              ? signature.getTypeParameterAtPosition(index)
              : declaredType
          if (!isEnumArgument(checker, type, esTreeNodeToTSNodeMap.get(argument)))
            context.report({ node: argument, messageId: 'magicArgument' })
        })
      },
    }
  },
}

// Cửa công khai của kit gói cho module khác (ADR-0037): registry nhãn bản ghi + registry mục hàng việc của menu + kiểu.

export type { ContractAccess } from "./adapters/contract-access.registry";
export { contractAccess, registerContractAccess } from "./adapters/contract-access.registry";
export { internalDirectoryPage } from "./adapters/directory-page";
export { type DirectoryPerson, internalDirectoryPeople } from "./adapters/directory-people";
export { createDocxConverter } from "./adapters/docx/index";
export { pgExternalOrgResolver } from "./adapters/ext-org.pg";
export { externalFirewall } from "./adapters/external-firewall.middleware";
export { flowRoutes } from "./adapters/flow.routes";
export { flowEngine, registerFlowEngine } from "./adapters/flow-engine.registry";
export { flowPortRegistry } from "./adapters/flow-port-registry";
export { flowReceiveState } from "./adapters/flow-receive-state";
export {
  type FormPrefillQuery,
  type FormPrefillResolver,
  formPrefillRegistry,
} from "./adapters/form-prefill-registry";
export { packMeRoutes } from "./adapters/me.route";
export {
  internalUsersAmong,
  memberNamesOf,
  selfContactOf,
} from "./adapters/member-names";
export { packMembersRoutes } from "./adapters/members.route";
export { createModuleRegistry, moduleRegistry } from "./adapters/module-registry";
export {
  constToolArgs,
  type NodeConfigIssue,
  type NodeConfigValidator,
  nodeConfigRegistry,
} from "./adapters/node-config-registry";
export { packOrgRoutes } from "./adapters/org.route";
export type { PackBell } from "./adapters/pack-bell";
export { packBell } from "./adapters/pack-bell";
export type { DirectoryRow } from "./adapters/pack-directory";
export {
  activeMembersAmong,
  activeUserOf,
  CREATOR_DEPARTMENTS_SQL,
  companyGroups,
  creatorDepartmentsOf,
  departmentsOfUsers,
  deptHeadOf,
  directoryRows,
  escalateTargetsOf,
  internalMembersOfGroups,
  tenantFlowTriggersOn,
} from "./adapters/pack-directory";
export type { PackFileboxClient } from "./adapters/pack-files.filebox";
export { createPackFiles, packFilesRepo } from "./adapters/pack-files.filebox";
export { packFilesRoutes } from "./adapters/pack-files.routes";
export { packGroups } from "./adapters/pack-groups";
export type { PackAccessView, PackGuardVars } from "./adapters/pack-guard.middleware";
export {
  packAccessInput,
  packEnabled,
  packGuard,
  packGuardOrPlatform,
  requestWho,
  tenantFeatureOn,
} from "./adapters/pack-guard.middleware";
export { packHosts } from "./adapters/pack-hosts";
export { packNavRoutes } from "./adapters/pack-nav.route";
export { packNavRegistry } from "./adapters/pack-nav-registry";
export { withPackJobRoleInTx, withPackRoleInTx } from "./adapters/pack-role-in-tx";
export type {
  PackStreamEvent,
  PackStreamFrame,
  PackStreamPublish,
  PackStreamPublishMany,
} from "./adapters/pack-stream-publish";
export { packStreamPublish, packStreamPublishMany } from "./adapters/pack-stream-publish";
export { PackToolRegistry } from "./adapters/pack-tools.registry";
export { createPackUow, packTenantOnly } from "./adapters/pack-uow";
export {
  createPartnerMailboxPortRegistry,
  partnerMailboxPort,
} from "./adapters/partner-mailbox-port";
export {
  createPartnerSignMailerRegistry,
  createPartnerSignPortRegistry,
  partnerSignMailer,
  partnerSignPort,
} from "./adapters/partner-sign-port";
export { createPdfConverter } from "./adapters/pdf/index";
export type { PeopleReader, Person } from "./adapters/people-reader";
export { peopleReader } from "./adapters/people-reader";
export { recordLabelRegistry } from "./adapters/record-label-registry";
export { shadowEmit } from "./adapters/shadow-emit";
export { checkSlotContract, flowAdapterSlots } from "./adapters/slot-contract.check";
export { slotRegistry } from "./adapters/slot-registry";
export { pgFlowTaskSignal } from "./adapters/task-signal.pg";
export {
  type WorkDirFacts,
  type WorkDirScope,
  type WorkPersonInfo,
  workAssigneesOf,
  workDirectoryOf,
} from "./adapters/work-directory";
export type {
  ActivityRow,
  ActivitySource,
  ActivityWindow,
  RecordHistory,
} from "./application/activity.ports";
export type { ContextLabeler, ContextSource } from "./application/context.ports";
export type { ExtDirectory, ExternalOrgResolver } from "./application/ext-org.ports";
export type { FlowActError, FlowActOutcome, FlowSlotAdapter } from "./application/flow.ports";
export { flowRuntime, flowRuntimeOn } from "./application/flow.ports";
export type {
  FactsReader,
  FlowAvailability,
  FlowEngine,
  FlowEventInput,
  FlowFacts,
  FlowFactValue,
  FlowOutline,
  FlowRunControl,
  FlowRunEnd,
  FlowRunStep,
  OutcomeHandler,
  OutcomeInput,
  OutcomeResult,
  ScheduledDue,
  ScheduledQuery,
  ScheduledSource,
} from "./application/flow-events.ports";
export type { KitTxRepos } from "./application/index-outbox";
export type {
  EventBinding,
  ModuleRegistry,
  ModuleVerifyOpts,
  NodeBinding,
} from "./application/module.ports";
export type { Notifier, NotifyInput, NotifyTxRepos } from "./application/notify";
export { orgForTenant } from "./application/pack-files.ports";
export type {
  PackNavCap,
  PackNavCountPort,
  PackNavRegistry,
  PackNavSource,
} from "./application/pack-nav.ports";
export { countedCap } from "./application/pack-nav.ports";
export type { OwnedRunOutcome } from "./application/pack-run-outcome.usecase";
export { ownedRunOutcome } from "./application/pack-run-outcome.usecase";
export type {
  PackActTarget,
  PackDecided,
  PackDecidedTask,
  PackModuleOutcome,
  PackOpenRun,
  PackOpenTask,
  PackReviewAct,
  PackRunCaller,
  PackRunOutcome,
  PackRunOutcomeSys,
  PackRunRef,
  PackRunRequest,
  PackRunSlot,
  PackRunsBridge,
  PackRunsPort,
  PackStepsView,
  PackStepView,
  PackTaskClaim,
  PackTaskEvent,
  PackWorkflow,
} from "./application/pack-runs.ports";
export type {
  PackToolArgs,
  PackToolCatalog,
  PackToolCtx,
  PackToolDef,
} from "./application/pack-tools.ports";
export type {
  PartnerMailboxPort,
  PartnerMailboxPortRegistry,
  PartnerNoticeInput,
  PartnerNoticeMail,
  PartnerPdf,
  PartnerReplyRow,
} from "./application/partner-mailbox.ports";
export type {
  PartnerSignMail,
  PartnerSignMailer,
  PartnerSignPublicPort,
  SignLinkFail,
  SignLinkResult,
} from "./application/partner-sign.ports";
export type { PackSystemUow, PackUow, PackWho } from "./application/ports";
export type { RecordLabelRegistry, RecordLabelSource } from "./application/record-label.ports";
export type {
  EventFlow,
  ResolvedSlot,
  RoutedSlot,
  RouteSlotFacts,
  SlotField,
  SlotIssue,
  SlotSpec,
} from "./application/slot.ports";
export { slotFields, slotNodes } from "./application/slot.ports";
export type { StartPackRunDeps, StartPackRunResult } from "./application/start-pack-run.usecase";
export { startPackRun } from "./application/start-pack-run.usecase";
// CR-127 · E10 · việc nhóm gắn bản ghi gói (Xác nhận mốc): gói chỉ ghi tín hiệu / đọc người giữ.
export type {
  FlowTaskHolder,
  FlowTaskKind,
  FlowTaskSignal,
  FlowTaskSignalResult,
  FlowTaskSubject,
} from "./application/task-signal.ports";
export type { DocxConverter } from "./domain/docx.rules";
export { externalSurfaceActions } from "./domain/external-access.rules";
export { checkPackAccess, packActionsFor } from "./domain/pack-access.rules";
export { PACK_SURFACES, slotFeatureKey, surfaceOf } from "./domain/pack-surface.rules";
export { PackToolBusinessError } from "./domain/pack-tool-error";
export type { PdfConverter, PdfResult } from "./domain/pdf.rules";

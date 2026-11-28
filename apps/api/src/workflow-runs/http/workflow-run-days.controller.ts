import { Controller, Inject, Req, UseInterceptors } from '@nestjs/common';
import {
  workflowRunRoutes as routes,
  type RouteInput,
} from '@pertexo/contracts/server';
import type { AbortableRequest } from '../../platform/http/request-operation-signal.js';
import { withRequestOperationSignal } from '../../platform/http/index.js';
import { In, Route } from '../../platform/http/route.js';
import { domainErrors } from '../../platform/http/problems/interceptor.js';
import { runFailure } from '../../problems/context/normalize-context-errors.js';
import {
  Caller,
  storeCaller,
  type WorkspaceCaller,
} from '../../workspaces/request/caller.js';
import type { WorkflowRunPersistence } from '../ports.js';

const WORKFLOW_RUN_READS = Symbol('WORKFLOW_RUN_READS');

@UseInterceptors(domainErrors(runFailure))
@Controller()
export class WorkflowRunDaysController {
  static readonly persistence = WORKFLOW_RUN_READS;

  constructor(
    @Inject(WORKFLOW_RUN_READS)
    private readonly reads: Pick<WorkflowRunPersistence, 'dailyCounts'>,
  ) {}

  @Route(routes.days)
  get(
    @Req() request: AbortableRequest,
    @Caller() caller: WorkspaceCaller,
    @In() { query }: RouteInput<typeof routes.days>,
  ) {
    return withRequestOperationSignal(request, (signal) =>
      this.reads.dailyCounts({
        ...query,
        ...storeCaller(caller),
        signal,
      }),
    );
  }
}

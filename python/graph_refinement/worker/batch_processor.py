from typing import Any

import structlog
from infrastructure.message_queue.job import JobDict
from infrastructure.message_queue.publisher import ResultPublisher

from graph_refinement.core.context import OperationRequest, OperationResult
from graph_refinement.core.errors import Code, GraphError
from graph_refinement.core.pipeline import Pipeline

GRAPH_OPERATION_REQUEST_VERSION = "1.0.0"
PYTHON_JOB_RESULT_VERSION = "1.0.0"


class BatchProcessor:
    """Processes batches of graph refinement tasks."""

    def __init__(
        self,
        pipeline: Pipeline,
        result_publisher: ResultPublisher,
    ):
        self.logger = structlog.get_logger(__name__)
        self.pipeline = pipeline
        self.result_publisher = result_publisher

    async def process_batch(self, jobs: list[JobDict]) -> None:
        """Process a batch of graph refinement requests."""
        if not jobs:
            return

        valid_request_list = []

        for job in jobs:
            request = job["data"]

            if self._is_valid_request(request):
                valid_request_list.append(request)
            else:
                result = self._build_failure_result(
                    request,
                    ValueError("Invalid graph refinement request"),
                )
                await self._publish_result(result)

        await self._process_with_pipeline(valid_request_list)

        self.logger.debug(
            "Batch processed successfully",
            batch_size=len(valid_request_list),
        )

    async def _process_with_pipeline(
        self,
        request_list: list[dict[str, Any]],
    ) -> None:
        for request in request_list:
            try:
                result = await self.pipeline.execute(
                    request=OperationRequest(
                        operation=request["operation"],
                        version=request["operationVersion"],
                        workflow_id=request["workflowId"],
                        intent_outbox_id=request["intentOutboxId"],
                        payload=request["payload"],
                        operation_id=request.get("operationId"),
                        expected_revision=request.get("expectedRevision"),
                    ),
                )

                result = self._build_success_result(request, result)

            except Exception as error:
                self.logger.exception(
                    "Graph refinement execution failed",
                    operation=request["operation"],
                    intent_outbox_id=request["intentOutboxId"],
                )

                result = self._build_failure_result(request, error)

            await self._publish_result(result)

    async def _publish_result(
        self,
        result: dict[str, Any],
    ) -> None:
        """Publish a single execution result."""
        await self.result_publisher.publish(result)

    @staticmethod
    def _is_valid_request(
        request: dict[str, Any],
    ) -> bool:
        """Validate the required graph refinement request fields."""
        return (
            request.get("version") == GRAPH_OPERATION_REQUEST_VERSION
            and isinstance(request.get("workflowId"), str)
            and isinstance(request.get("intentOutboxId"), str)
            and isinstance(request.get("operation"), str)
            and isinstance(request.get("operationVersion"), str)
            and isinstance(request.get("payload"), dict)
            and (
                "operationId" not in request
                or (
                    isinstance(request["operationId"], str)
                    and bool(request["operationId"])
                )
            )
            and (
                "expectedRevision" not in request
                or isinstance(request["expectedRevision"], str)
            )
        )

    @staticmethod
    def _build_success_result(
        request: dict[str, Any],
        execution_result: OperationResult,
    ) -> dict[str, Any]:
        return {
            "version": PYTHON_JOB_RESULT_VERSION,
            "workflowId": request["workflowId"],
            "intentOutboxId": request["intentOutboxId"],
            "status": "SUCCESS",
            "execution": {
                "records": execution_result.records,
                "metadata": execution_result.metadata,
            },
        }

    @staticmethod
    def _build_failure_result(
        request: dict[str, Any],
        error: Exception,
    ) -> dict[str, Any]:
        """Build a FAILURE result for a single request."""
        return {
            "version": PYTHON_JOB_RESULT_VERSION,
            "workflowId": request.get("workflowId"),
            "intentOutboxId": request.get("intentOutboxId"),
            "status": "FAILURE",
            "error": (
                error
                if isinstance(error, GraphError)
                else GraphError(
                    Code.INVALID_OPERATION
                    if isinstance(error, (ValueError, TypeError, KeyError))
                    else Code.GRAPH_INVARIANT_VIOLATION
                )
            ).as_dict(),
        }

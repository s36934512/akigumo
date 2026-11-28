from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class OperationRequest:
    operation: str
    version: str
    workflow_id: str
    intent_outbox_id: str
    payload: dict[str, Any]


@dataclass
class ExecutionContext:
    request: OperationRequest

    metadata: dict[str, Any] = field(default_factory=dict)
    prepared_data: dict[str, Any] = field(default_factory=dict)
    execution_data: dict[str, Any] = field(default_factory=dict)


@dataclass
class OperationResult:
    records: list[dict[str, Any]] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)

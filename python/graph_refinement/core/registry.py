from collections.abc import Iterable

from .errors import Code, GraphError
from .operation import BaseOperation

type OperationKey = tuple[str, str]


def _is_valid_key(operation_name: object, version: object) -> bool:
    return (
        isinstance(operation_name, str)
        and bool(operation_name.strip())
        and isinstance(version, str)
        and bool(version.strip())
    )


class OperationRegistry:
    """Resolve exact operation versions. Instances are shared across requests."""

    def __init__(self, operation_list: Iterable[BaseOperation]) -> None:
        self._operation_map: dict[OperationKey, BaseOperation] = {}

        for operation in operation_list:
            name = getattr(operation, "operation", None)
            version = operation.version
            if not _is_valid_key(name, version):
                raise ValueError(
                    f"Invalid operation registration: {type(operation).__name__}"
                )

            key = (operation.operation, version)
            if key in self._operation_map:
                raise ValueError(f"Duplicate operation: {key}")

            self._operation_map[key] = operation

    def get(self, operation_name: str, version: str) -> BaseOperation:
        if not _is_valid_key(operation_name, version):
            raise GraphError(Code.INVALID_OPERATION, reason="INVALID_OPERATION_KEY")

        operation = self._operation_map.get((operation_name, version))
        if operation is None:
            raise GraphError(
                Code.INVALID_OPERATION,
                reason="UNKNOWN_OPERATION_VERSION",
                operation=operation_name,
                version=version,
            )

        return operation

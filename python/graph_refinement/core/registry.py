from graph_refinement.core.operation import BaseOperation


class OperationRegistry:
    def __init__(
        self,
        operation_list: list[BaseOperation],
    ) -> None:
        self._operation_map: dict[
            tuple[str, str],
            BaseOperation,
        ] = {}

        for operation in operation_list:
            key = (operation.operation, operation.version)

            if key in self._operation_map:
                raise ValueError(f"Duplicate operation: {key}")

            self._operation_map[key] = operation

    def get(
        self,
        operation_name: str,
        version: str,
    ) -> BaseOperation:
        key = (operation_name, version)
        operation = self._operation_map.get(key)

        if operation is None:
            raise ValueError(f"Unknown operation version: {key}")

        return operation

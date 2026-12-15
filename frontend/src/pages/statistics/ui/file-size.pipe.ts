import { Pipe, type PipeTransform } from "@angular/core";

@Pipe({ name: "fileSize" })
export class FileSizePipe implements PipeTransform {
    transform(value: string): string {
        const bytes = BigInt(value);
        const unitList = ["B", "KB", "MB", "GB", "TB", "PB"];

        let unitIndex = 0;
        let divisor = 1n;

        while (bytes >= divisor * 1024n && unitIndex < unitList.length - 1) {
            divisor *= 1024n;
            unitIndex++;
        }

        if (unitIndex === 0) {
            return `${bytes} B`;
        }

        const whole = bytes / divisor;
        const decimal = ((bytes % divisor) * 10n) / divisor;

        return `${whole}.${decimal} ${unitList[unitIndex]}`;
    }
}

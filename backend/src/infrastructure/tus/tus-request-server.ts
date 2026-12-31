import { type CancellationContext, Server } from "@tus/server";
import type { ContentfulStatusCode } from "hono/utils/http-status";

// Each instance handles one request.
export class TransferRequestServer extends Server {
    private context?: CancellationContext;
    private abortedStatus?: ContentfulStatusCode;

    get abortStatus() {
        return this.abortedStatus;
    }

    protected override createContext() {
        this.context = super.createContext();

        if (this.abortedStatus !== undefined) {
            this.context.abort();
        }

        return this.context;
    }

    abortTransfer(status: ContentfulStatusCode) {
        // Preserve the first abort reason.
        if (this.abortedStatus !== undefined) {
            return;
        }

        this.abortedStatus = status;
        this.context?.abort();
    }
}

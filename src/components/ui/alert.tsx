import * as React from "react";
import { cn } from "@/lib/utils";

function Alert({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="alert" className={cn("rounded-lg border p-3 text-sm", className)} {...props} />;
}

export { Alert };

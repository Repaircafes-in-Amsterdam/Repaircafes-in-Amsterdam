import { ReactNode } from "react";

export default function Details({ children }: { children: ReactNode }) {
  return (
    <details className="group bg-blue-250 mb-3 px-3 [&>:last-child]:pb-2 [&>:nth-child(2)]:mt-2">
      {children}
    </details>
  );
}

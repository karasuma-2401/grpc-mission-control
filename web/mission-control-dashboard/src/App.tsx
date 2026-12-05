import { useState } from "react";

import LabShell, { type LabPage } from "./components/layout/LabShell";

import UnaryLab from "./UnaryLab";

import ServerStreamingLab from "./ServerStreamingLab";

import BidirectionalStreamingLab from "./BidirectionalStreamingLab";

import DataTransferLab from "./DataTransferLab";

import PerformanceLab from "./PerformanceLab";

export default function App() {
  const [page, setPage] = useState<LabPage>("unary");

  return (
    <LabShell page={page} onNavigate={setPage}>
      {page === "unary" && <UnaryLab />}

      {page === "server-streaming" && <ServerStreamingLab />}

      {page === "bidirectional-streaming" && <BidirectionalStreamingLab />}

      {page === "client-streaming" && (
        <DataTransferLab key="client-streaming" initialMode="chunked" />
      )}

      {page === "data-transfer" && (
        <DataTransferLab key="data-transfer" initialMode="oversized-unary" />
      )}

      {page === "performance" && <PerformanceLab />}
    </LabShell>
  );
}

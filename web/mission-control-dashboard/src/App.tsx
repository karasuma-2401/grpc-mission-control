import { useState } from "react";

import LabShell, { type LabPage } from "./components/layout/LabShell";

import UnaryLab from "./UnaryLab";
import ServerStreamingLab from "./ServerStreamingLab";

export default function App() {
  const [page, setPage] = useState<LabPage>("unary");

  return (
    <LabShell page={page} onNavigate={setPage}>
      {page === "unary" ? <UnaryLab /> : <ServerStreamingLab />}
    </LabShell>
  );
}

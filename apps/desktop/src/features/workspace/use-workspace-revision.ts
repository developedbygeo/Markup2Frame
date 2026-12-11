import { useEffect, useState } from "react";
import { onWorkspaceChanged } from "@/api/workspace";

export function useWorkspaceRevision(): number {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const listening = onWorkspaceChanged(() => {
      setRevision((current) => current + 1);
    });

    return () => {
      void listening.then((stopListening) => {
        stopListening();
      });
    };
  }, []);

  return revision;
}

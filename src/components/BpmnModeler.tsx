"use client";

import { useEffect, useRef } from "react";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-js.css";
import "bpmn-js/dist/assets/bpmn-font/css/bpmn-embedded.css";

type ModelerHandle = {
  destroy: () => void;
  saveXML: (opts: { format: boolean }) => Promise<{ xml?: string }>;
  importXML: (xml: string) => Promise<unknown>;
  on: (event: string, cb: () => void) => void;
};

export function BpmnModeler({ xml, onChange }: { xml: string; onChange: (xml: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const modelerRef = useRef<ModelerHandle | null>(null);
  const onChangeRef = useRef(onChange);
  const imported = useRef("");
  onChangeRef.current = onChange;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("bpmn-js/lib/Modeler");
      if (!host.current || cancelled) return;
      const modeler = new mod.default({ container: host.current }) as unknown as ModelerHandle;
      modelerRef.current = modeler;
      if (xml) {
        await modeler.importXML(xml);
        imported.current = xml;
      }
      modeler.on("commandStack.changed", () => {
        void modeler.saveXML({ format: true }).then((saved) => {
          if (saved.xml) {
            imported.current = saved.xml;
            onChangeRef.current(saved.xml);
          }
        });
      });
    })().catch(() => undefined);
    return () => {
      cancelled = true;
      modelerRef.current?.destroy();
      modelerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!xml || xml === imported.current || !modelerRef.current) return;
    imported.current = xml;
    void modelerRef.current.importXML(xml);
  }, [xml]);

  return <div ref={host} style={{ height: 460, border: "1px solid var(--line)", borderRadius: 16, background: "var(--bg-elev)", direction: "ltr" }} />;
}

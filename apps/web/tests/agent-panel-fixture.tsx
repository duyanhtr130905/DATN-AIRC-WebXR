import { useState } from "react";
import { createRoot } from "react-dom/client";
import AgentPanel from "../src/features/agents/AgentPanel.tsx";
import { agentConversationKey } from "../src/features/agents/contract.ts";

function Harness() {
    const [session, setSession] = useState({id: "synthetic-a", status: "active"});
    return <>
        <button onClick={() => setSession({id:"synthetic-b", status:"active"})}>Đổi phiên thử</button>
        <button onClick={() => setSession({...session, status:"completed"})}>Đóng phiên thử</button>
        <AgentPanel key={agentConversationKey("fixture-v2", session)}
            active={session.status === "active"} selected={null} canLook={id => id !== "P507-LECTURER"} look={() => {}} />
    </>;
}

createRoot(document.getElementById("root")!).render(<Harness />);

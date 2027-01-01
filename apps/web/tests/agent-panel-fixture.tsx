import { useState } from "react";
import { createRoot } from "react-dom/client";
import AgentAdmin from "../src/features/agents/AgentAdmin.tsx";
import AgentPanel from "../src/features/agents/AgentPanel.tsx";
import { agentConversationKey } from "../src/features/agents/contract.ts";

import { AdminProductReports } from "../src/pages/admin/AdminProductReports.tsx";

function Harness() {
    const [session, setSession] = useState({id: "synthetic-a", status: "active"});
    const [revision,setRevision] = useState("fixture-v2");
    const [looks,setLooks] = useState(0);
    const [admin,setAdmin]=useState(false);
    if(location.search==="?reports")return <AdminProductReports csrf="fixture" initialMode="sessions" onAuthExpired={()=>{}}/>;
    if(admin)return <AgentAdmin csrf="fixture" onSignedOut={()=>setAdmin(false)}/>;
    return <>
        <button onClick={() => setRevision("fixture-v3")}>Đổi revision</button>
        <output data-testid="looks">{looks}</output>
        <button onClick={() => setSession({id:"synthetic-b", status:"active"})}>Đổi phiên thử</button>
        <button onClick={() => setSession({...session, status:"completed"})}>Đóng phiên thử</button>
        <button onClick={()=>setAdmin(true)}>Mở quản trị thử</button>
        <AgentPanel key={agentConversationKey(revision, session)}
            active={session.status === "active"} selected={null} canLook={id => id !== "P507-LECTURER"} look={() => setLooks(n=>n+1)} />
    </>;
}

createRoot(document.getElementById("root")!).render(<Harness />);

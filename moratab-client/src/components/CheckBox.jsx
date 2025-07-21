import { useState } from "react";

import "./CheckBox.css";

export default function CheckBox(props) {
    const [active, setActive] = useState(false);

    return (<label className={`CheckBox-container ${active ? "active" : ""}`} id="CheckBox-container" htmlFor="CheckBox">

        <input hidden id={props.id ?? "CheckBox"} type="checkbox" onClick={() => { setActive(!active); }}></input>
        
    </label>);
}

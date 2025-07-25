import { useState } from "react";

import "./CheckBox.css";

export default function CheckBox(props) {
    const [active, setActive] = useState(false);

    return (<label className={`CheckBox-container ${active ? "active" : ""}`} id="CheckBox-container" htmlFor="CheckBox" tabIndex="0">

        <input hidden id="CheckBox" type="checkbox" onClick={() => { setActive(!active); }} value={active ? "on" : "off"} {...props}></input>
        
    </label>);
}

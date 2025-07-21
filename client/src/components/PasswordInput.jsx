import { useState } from "react";

import "./PasswordInput.css";

export default function PasswordInput(props) {
    const [visible, setVisible] = useState(false);

    return (<div className="PasswordInput-container">

        <input
            required
            id={props.id ?? "PasswordInput"}
            type={visible ? "text" : "password"}
            autoComplete="off"
            ref={props.inputRef}
        />
        <button className={visible ? "active" : ""} type="button" onClick={() => { setVisible(!visible); }}></button>
        
    </div>);
}
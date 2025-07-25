import { useState } from "react";

import "./PasswordInput.css";

export default function PasswordInput(props) {
    const [visible, setVisible] = useState(false);

    return (<div className="PasswordInput-container">

        <input required id="PasswordInput" type={visible ? "text" : "password"} autoComplete="off" {...props} />
        <button className={visible ? "active" : ""} type="button" onClick={() => { setVisible(!visible); }}></button>
        
    </div>);
}
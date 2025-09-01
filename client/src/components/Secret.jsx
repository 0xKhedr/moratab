import { useState } from "react";

import "./Secret.css";

export default function Secret(props) {
    const [visible, setVisible] = useState(false);

    const handleVisibilityClick = () => {
        setVisible(!visible);
    }

    return (
        <div className="Secret-container">
            <input id="Secret" type={visible ? "text" : "password"} autoComplete="off" {...props} />
            <button className={visible ? "active" : ""} type="button" onClick={handleVisibilityClick}></button>
        </div>
    );
}

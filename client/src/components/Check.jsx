import { useState } from "react";

import "./Check.css";

export default function Check(props) {
    const [active, setActive] = useState(false);

    const handleChange = () => {
        setActive(!active);
    };

    return (
        <label htmlFor={props.id ?? "Check"} className={`Check-outline ${active ? "active" : ""}`} tabIndex="0" onChange={handleChange}>
            <input hidden id="Check" type="checkbox"  value={active ? "on" : "off"} {...props}></input>
        </label>
    );
}

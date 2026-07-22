import * as React from "react";
import { Input } from "@/components/ui/input";

const valueToDisplay = (v) => {
  if (!v) return "";
  const parts = String(v).replace("/", "-").split("-");
  if (parts.length === 2 && parts[0].length === 4) return `${parts[1]}/${parts[0]}`;
  return v;
};

const digitsToDisplay = (d) => {
  const d2 = d.slice(0, 6);
  if (d2.length <= 2) return d2;
  return `${d2.slice(0, 2)}/${d2.slice(2)}`;
};

const displayToValue = (disp) => {
  const digits = (disp || "").replace(/\D/g, "").slice(0, 6);
  if (digits.length < 6) return "";
  return `${digits.slice(2, 6)}-${digits.slice(0, 2)}`;
};

const MonthInput = React.forwardRef(({ value, onChange, ...props }, ref) => {
  const [display, setDisplay] = React.useState(valueToDisplay(value));

  React.useEffect(() => {
    setDisplay(valueToDisplay(value));
  }, [value]);

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
    const disp = digitsToDisplay(digits);
    setDisplay(disp);
    if (onChange) onChange(displayToValue(disp));
  };

  return (
    <Input
      ref={ref}
      inputMode="numeric"
      value={display}
      onChange={handleChange}
      placeholder="MM/AAAA"
      {...props}
    />
  );
});
MonthInput.displayName = "MonthInput";

export default MonthInput;
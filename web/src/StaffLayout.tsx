import { useState } from 'react';
import { NavLink, Outlet, useOutletContext } from 'react-router';

const NAME_KEY = 'papertrail-name';

/** The typed name used for order history. It stands in for a login. */
export const useStaffName = () => useOutletContext<string>();

export function StaffLayout() {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');

  function changeName(value: string) {
    setName(value);
    localStorage.setItem(NAME_KEY, value);
  }

  return (
    <>
      <header>
        <strong>PaperTrail</strong>
        <nav>
          <NavLink to="/" end>All orders</NavLink>
          <NavLink to="/today">Today's 10</NavLink>
        </nav>
        <label className="your-name">
          Your name
          <input value={name} onChange={(e) => changeName(e.target.value)} maxLength={100} />
        </label>
      </header>
      <main>
        <Outlet context={name} />
      </main>
    </>
  );
}

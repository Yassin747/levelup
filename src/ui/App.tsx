import { Navigate, NavLink, Route, Routes } from 'react-router';
import { PixelIcon } from './PixelIcon';
import { tabs } from './tabs';

export function App() {
  return (
    <div className="app">
      <main className="screen">
        <Routes>
          {tabs.map((tab) => (
            <Route
              key={tab.path}
              path={tab.path}
              element={
                <>
                  <h1>{tab.name}</h1>
                  <p className="panel">{tab.comingNext}</p>
                </>
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="tab-bar" aria-label="Main">
        {tabs.map((tab) => (
          <NavLink key={tab.path} to={tab.path} end className="tab">
            <PixelIcon rows={tab.icon} />
            {tab.name}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

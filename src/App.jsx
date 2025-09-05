import { useState, useEffect } from "react";
import CountdownScreen from "./screens/CountdownScreen";
import SettingsScreen from "./screens/SettingsScreen";
import UpdatePrompt from "./components/UpdatePrompt";

export default function App() {
  const [countdowns, setCountdowns] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    // 1. Neue Struktur prüfen
    const savedNew = localStorage.getItem("countdownData");
    if (savedNew) {
      const parsed = JSON.parse(savedNew);
      setCountdowns(parsed.countdowns || []);
      setActiveId(parsed.activeId || (parsed.countdowns[0]?.id ?? null));
      return;
    }

    // 2. Alte Struktur migrieren
    const savedOld = localStorage.getItem("countdownSettings");
    if (savedOld) {
      const parsed = JSON.parse(savedOld);
      const newId = "c" + Date.now();
      const migratedCountdown = {
        id: newId,
        name: parsed.name || "",
        targetDate: parsed.targetDate || "",
        showWorkdays: parsed.showWorkdays ?? false,
        includeHolidays: parsed.includeHolidays ?? false,
        bundesland: parsed.bundesland || "BY",
        urlaubstage: parsed.urlaubstage ?? 30,
        genommen: parsed.genommen ?? 0,
        displayFormat: parsed.displayFormat || "days",
      };

      const migrated = {
        countdowns: [migratedCountdown],
        activeId: newId,
      };

      // Neue Struktur speichern & alte entfernen
      localStorage.setItem("countdownData", JSON.stringify(migrated));
      localStorage.removeItem("countdownSettings");

      setCountdowns(migrated.countdowns);
      setActiveId(migrated.activeId);
    }
  }, []);

  // Speichern in LocalStorage
  const persist = (newCountdowns, newActiveId) => {
    setCountdowns(newCountdowns);
    setActiveId(newActiveId);
    localStorage.setItem(
      "countdownData",
      JSON.stringify({ countdowns: newCountdowns, activeId: newActiveId })
    );
  };

  const activeSettings = countdowns.find((c) => c.id === activeId) || null;

  const saveSettings = (newSettings) => {
    let updatedCountdowns;

    if (!newSettings.id && activeSettings) {
      newSettings.id = activeSettings.id;
    }

    if (newSettings.id && countdowns.some((c) => c.id === newSettings.id)) {
      updatedCountdowns = countdowns.map((c) =>
        c.id === newSettings.id ? newSettings : c
      );
    } else {
      const newId = "c" + Date.now();
      newSettings.id = newId;
      updatedCountdowns = [...countdowns, newSettings];
    }

    persist(updatedCountdowns, newSettings.id);
    setShowSettings(false);
  };

  const deleteSettings = () => {
    const updated = countdowns.filter((c) => c.id !== activeId);
    const newActiveId = updated.length > 0 ? updated[0].id : null;
    persist(updated, newActiveId);
    setShowSettings(true);
  };

  const addNewCountdown = () => {
    const newId = "c" + Date.now();
    const newCountdown = {
      id: newId,
      name: "",
      targetDate: "",
      showWorkdays: false,
      includeHolidays: false,
      bundesland: "BY",
      urlaubstage: 30,
      genommen: 0,
      displayFormat: "days",
    };
    setCountdowns([...countdowns, newCountdown]);
    setActiveId(newId);
    setShowSettings(true);
  };

  const updateCountdown = (updated) => {
    const updatedCountdowns = countdowns.map((c) =>
      c.id === updated.id ? updated : c
    );
    persist(updatedCountdowns, activeId);
  };

  return (
    <>
      {!activeSettings || showSettings ? (
        <SettingsScreen
          onSave={saveSettings}
          onCancel={() => setShowSettings(false)}
          initialSettings={activeSettings}
          onDelete={deleteSettings}
        />
      ) : (
        <CountdownScreen
          settings={activeSettings}
          onEdit={() => setShowSettings(true)}
          allCountdowns={countdowns}
          activeId={activeId}
          setActiveId={setActiveId}
          onAddNew={addNewCountdown}
          onUpdate={updateCountdown}
        />
      )}
      <UpdatePrompt />
    </>
  );
}

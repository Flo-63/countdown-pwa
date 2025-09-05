import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  calculateRemainingWorkdays,
  calculateRemainingWorkdaysWithHolidays,
} from "../utils/workdayCalculator";

// Kleine Komponente für rollende Zahlen
function RollingNumber({ value }) {
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={value}
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ duration: 0.3 }}
        style={{
          display: "inline-block",
          minWidth: "2ch",
          textAlign: "center",
          fontVariantNumeric: "tabular-nums", // gleichbreite Ziffern
        }}
      >
        {String(value).padStart(2, "0")}
      </motion.span>
    </AnimatePresence>
  );
}

export default function CountdownScreen({
  settings,
  onEdit,
  allCountdowns,
  activeId,
  setActiveId,
  onAddNew,
  onUpdate,
}) {
  const [now, setNow] = useState(new Date());
  const [workdaysLeft, setWorkdaysLeft] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [formatMenuOpen, setFormatMenuOpen] = useState(false);

  // Stabilisiertes targetDate
  const targetDate = useMemo(
    () => (settings?.targetDate ? new Date(settings.targetDate) : null),
    [settings?.targetDate]
  );

  const diffMs = targetDate ? targetDate - now : 0;
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));

  const daysLeft = Math.floor(diffSec / (60 * 60 * 24));
  const hoursLeft = Math.floor((diffSec % (60 * 60 * 24)) / (60 * 60));
  const minutesLeft = Math.floor((diffSec % (60 * 60)) / 60);
  const secondsLeft = diffSec % 60;

  // Live-Update
  useEffect(() => {
    let timer;
    if (settings?.displayFormat === "full") {
      timer = setInterval(() => setNow(new Date()), 1000); // jede Sekunde
    } else {
      timer = setInterval(() => setNow(new Date()), 60000); // jede Minute
    }
    return () => clearInterval(timer);
  }, [settings?.displayFormat]);

    // Workdays berechnen
   useEffect(() => {
    const run = async () => {
      if (settings?.showWorkdays && targetDate) {
        if (settings.includeHolidays) {
          const days = await calculateRemainingWorkdaysWithHolidays(
            settings,
            new Date(),
            targetDate
          );
          setWorkdaysLeft(Math.floor(days)); // ✅ Ganze Zahl
        } else {
          const days = calculateRemainingWorkdays(
            settings,
            new Date(),
            targetDate
          );
          setWorkdaysLeft(Math.floor(days)); // ✅ Ganze Zahl
        }
      }
    };
    void run();
  }, [settings, targetDate, now]); // ✅ hängt jetzt auch an "now"


  // Formatierte Anzeige für Kalendertage
  function formatCountdown() {
    if (!targetDate) return "Bitte Datum einstellen";

    switch (settings?.displayFormat || "days") {
      case "days":
        return `${daysLeft} Kalendertage`;
      case "days_hours":
        return `${daysLeft} Tage, ${hoursLeft} Std.`;
      case "days_hours_minutes":
        return `${daysLeft} Tage, ${hoursLeft} Std., ${minutesLeft} Min.`;
      case "full":
        return (
          <div style={{ fontSize: "24px" }}>
            <span>{daysLeft} Tage </span>
            <RollingNumber value={hoursLeft} />:
            <RollingNumber value={minutesLeft} />:
            <RollingNumber value={secondsLeft} />
          </div>
        );
      default:
        return `${daysLeft} Kalendertage`;
    }
  }

  function changeFormat(newFormat) {
    onUpdate({ ...settings, displayFormat: newFormat });
    setFormatMenuOpen(false);
  }

  return (
    <div style={styles.container}>
      <img src="/icons/icon-192x192.png" alt="App Icon" style={styles.icon} />
      {/* Fallback falls kein Ziel-Datum */}
      {!targetDate ? (
        <>
          <h2>Bitte zuerst ein Enddatum einstellen</h2>
          <button onClick={onEdit} style={styles.editButton}>
            ⚙️ Einstellungen
          </button>
        </>
      ) : (
        <>
          {/* Countdown Name mit Menü */}
          <div style={styles.nameWrapper}>
            <h1 style={styles.title} onClick={() => setMenuOpen(!menuOpen)}>
              {settings?.name || "Unbenannter Countdown"}
            </h1>

            {menuOpen && (
              <div style={styles.menu}>
                {allCountdowns.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      ...styles.menuItem,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontWeight: c.id === activeId ? "bold" : "normal",
                    }}
                  >
                    <span
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        setActiveId(c.id);
                        setMenuOpen(false);
                      }}
                    >
                      {c.name}
                    </span>
                    <span
                      style={{ cursor: "pointer", marginLeft: "10px" }}
                      onClick={() => {
                        setActiveId(c.id);
                        setMenuOpen(false);
                        onEdit(); // Einstellungen öffnen
                      }}
                    >
                      ⚙️
                    </span>
                  </div>
                ))}
                <div
                  style={{ ...styles.menuItem, color: "#007bff" }}
                  onClick={() => {
                    setMenuOpen(false);
                    onAddNew();
                  }}
                >
                  + Neuer Countdown
                </div>
              </div>
            )}
          </div>

          {/* Kalendertage mit Formatwahl */}
          <div style={styles.formatWrapper}>
            <div onClick={() => setFormatMenuOpen(!formatMenuOpen)}>
              {formatCountdown()}
            </div>

            {formatMenuOpen && (
              <div style={styles.menu}>
                <div
                  style={styles.menuItem}
                  onClick={() => changeFormat("days")}
                >
                  Nur Tage
                </div>
                <div
                  style={styles.menuItem}
                  onClick={() => changeFormat("days_hours")}
                >
                  Tage + Stunden
                </div>
                <div
                  style={styles.menuItem}
                  onClick={() => changeFormat("days_hours_minutes")}
                >
                  Tage + Stunden + Minuten
                </div>
                <div
                  style={styles.menuItem}
                  onClick={() => changeFormat("full")}
                >
                  Volles Format (d hh:mm:ss)
                </div>
              </div>
            )}
          </div>

          {/* Arbeitstage */}
          {settings?.showWorkdays && (
            <h2 style={styles.text}>
              {workdaysLeft !== null
                ? `${workdaysLeft} Arbeitstage`
                : "Berechne..."}
            </h2>
          )}
        </>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100vh",
    width: "100vw",
    fontFamily: "Arial, sans-serif",
    textAlign: "center",
    backgroundColor: "#000000",
    color: "#ffffff",
  },
  nameWrapper: { position: "relative" },
  icon: { width: "80px", height: "80px", marginBottom: "15px" },
  title: { fontSize: "28px", marginBottom: "15px", cursor: "pointer" },
  formatWrapper: { position: "relative" },
  menu: {
    position: "absolute",
    top: "100%",
    left: "50%",
    transform: "translateX(-50%)",
    backgroundColor: "#222",
    border: "1px solid #444",
    borderRadius: "6px",
    marginTop: "5px",
    zIndex: 1000,
    minWidth: "240px",
    textAlign: "left",
  },
  menuItem: {
    padding: "10px",
    cursor: "pointer",
  },
  text: { fontSize: "20px", margin: "8px 0", cursor: "pointer" },
  editButton: {
    marginTop: "25px",
    padding: "12px 24px",
    fontSize: "16px",
    borderRadius: "8px",
    border: "none",
    backgroundColor: "#007bff",
    color: "white",
    cursor: "pointer",
  },
};

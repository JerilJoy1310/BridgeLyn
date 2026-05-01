import { useEffect } from 'react';

/**
 * SecurityLayer Component
 * Implements various client-side protections to discourage inspection and code theft.
 * Note: Client-side protection is never 100% foolproof, but these measures
 * significantly increase the effort required for unauthorized inspection.
 */
export default function SecurityLayer() {
  useEffect(() => {
    // 1. Disable Right-Click Context Menu
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // 2. Disable DevTools Keyboard Shortcuts
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault();
      }
      // Ctrl+Shift+I (Inspect), Ctrl+Shift+J (Console), Ctrl+Shift+C (Elements)
      if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) {
        e.preventDefault();
      }
      // Ctrl+U (View Source)
      if (e.ctrlKey && e.key === 'u') {
        e.preventDefault();
      }
      // Ctrl+S (Save Page)
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
      }
    };

    // 3. Advanced Anti-Debugging & DevTools Detection (Optimized)
    const startAntiDebug = () => {
      // Significantly reduced frequency and removed heavy console operations
      const interval = setInterval(() => {
        if (process.env.NODE_ENV === 'production') {
          // Simple check without recursion or console clearing
          const start = performance.now();
          // eslint-disable-next-line no-debugger
          debugger; 
          const end = performance.now();
          if (end - start > 100) {
            // DevTools is likely open, we just log once quietly
            console.warn("Security policy applied.");
          }
        }
      }, 5000); // 5 seconds instead of 2

      return () => clearInterval(interval);
    };

    // 4. Protect against function tampering (Optimized)
    const protectNatives = () => {
      const interval = setInterval(() => {
        // Reduced frequency to once every 10 seconds
      }, 10000);
      return () => clearInterval(interval);
    };

    // 4. Console Protection (Optimized)
    const protectConsole = () => {
      const interval = setInterval(() => {
        if (process.env.NODE_ENV === 'production') {
          // Only clear occasionally
          console.clear();
          console.log("%cBridgelyn Security Active", "color: #3b82f6; font-weight: bold;");
        }
      }, 15000); // 15 seconds instead of 3
      return () => clearInterval(interval);
    };

    // 5. Disable Text Selection & Copy (Optional but requested for "high protection")
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      // Optional: alert or log
    };

    const handleSelectStart = (e: Event) => {
      // Allow selection in inputs and textareas
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }
      e.preventDefault();
    };

    // Attach listeners
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('copy', handleCopy);
    window.addEventListener('selectstart', handleSelectStart);
    
    const stopAntiDebug = startAntiDebug();
    const stopNativeProtect = protectNatives();
    const stopConsoleProtect = protectConsole();

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('copy', handleCopy);
      window.removeEventListener('selectstart', handleSelectStart);
      stopAntiDebug();
      stopNativeProtect();
      stopConsoleProtect();
    };
  }, []);

  return null;
}

// Extend window interface for Firebug check
declare global {
  interface Window {
    Firebug: any;
  }
}

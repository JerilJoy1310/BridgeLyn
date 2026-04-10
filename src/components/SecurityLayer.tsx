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

    // 3. Advanced Anti-Debugging & DevTools Detection
    const startAntiDebug = () => {
      let devtoolsOpen = false;
      
      // Detection via getter (triggers when console tries to log/evaluate the object)
      const element = new Image();
      Object.defineProperty(element, 'id', {
        get: () => {
          devtoolsOpen = true;
          throw new Error('DevTools detected');
        }
      });

      // Detection via performance timing
      const checkPerformance = () => {
        const start = performance.now();
        // eslint-disable-next-line no-debugger
        debugger; 
        const end = performance.now();
        if (end - start > 100) {
          devtoolsOpen = true;
        }
      };

      const interval = setInterval(() => {
        // Try to trigger the getter
        console.log(element);
        console.clear();

        if (devtoolsOpen) {
          console.clear();
          console.log("%cACCESS RESTRICTED", "color: red; font-size: 40px; font-weight: bold;");
          console.log("%cSecurity protocol active. Unauthorized inspection detected.", "color: white;");
          
          // Aggressive debugger trap - only in production to avoid dev friction
          if (process.env.NODE_ENV === 'production') {
            (function() {
              (function a() {
                // eslint-disable-next-line no-debugger
                debugger;
                a();
              }());
            }());
          }
        }
        
        // Reset for next check
        devtoolsOpen = false;
      }, 2000);

      return () => clearInterval(interval);
    };

    // 4. Protect against function tampering
    const protectNatives = () => {
      const nativeLog = console.log;
      const interval = setInterval(() => {
        if (console.log !== nativeLog) {
          window.location.reload(); // Reload if someone tries to hijack console.log
        }
      }, 5000);
      return () => clearInterval(interval);
    };

    // 4. Console Protection
    // Overwrite console methods to prevent logging or to clear it
    const protectConsole = () => {
      const noop = () => {};
      // We don't want to completely break the app's own logging during development
      // but we can clear it frequently.
      const interval = setInterval(() => {
        if (process.env.NODE_ENV === 'production') {
          console.clear();
          console.log("%cBridgelyn Security Active", "color: #3b82f6; font-weight: bold;");
        }
      }, 3000);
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

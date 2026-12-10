import React from 'react';
import { AlertTriangle, RefreshCw, WifiOff, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ConnectionBanner: React.FC = () => {
  const { connectionStatus, serverRestartedNotice, dismissServerRestartNotice } = useApp();

  return (
    <>
      {(connectionStatus === 'reconnecting' || connectionStatus === 'disconnected') && (
        <div className="bg-amber-500/15 border-b border-amber-500/40 px-4 py-2 text-xs font-bold text-amber-200 flex items-center justify-center gap-2">
          {connectionStatus === 'reconnecting' ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Reconnecting to ABHI CITY server... Your guest session will resume automatically.
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-rose-400" />
              Disconnected from server. Free hosting servers may sleep after inactivity — retrying...
            </>
          )}
        </div>
      )}

      {serverRestartedNotice && (
        <div className="bg-[#8B5CF6]/20 border-b border-[#8B5CF6]/40 px-4 py-2 text-xs font-semibold text-purple-100 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#FFC857] shrink-0" />
          <span>
            The server recently restarted (in-memory Free Guest Mode). Previous active rooms were reset, and a fresh guest session is active.
          </span>
          <button
            type="button"
            onClick={dismissServerRestartNotice}
            aria-label="Dismiss notice"
            className="ml-2 rounded-lg bg-white/10 p-1 hover:bg-white/20"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};

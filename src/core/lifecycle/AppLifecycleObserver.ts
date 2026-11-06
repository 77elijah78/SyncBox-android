import { AppState, type AppStateStatus } from 'react-native';
import { SyncBoxNative } from 'syncbox-native';

export interface LifecycleHooks {
  getDesiredPreviewHz: () => number;
  onReturnedToForeground: () => void;
}

/**
 * Coordinates Android foreground/background transitions:
 * - While SyncBox is backgrounded, disables JS UI edge preview events (0 Hz) so the
 *   Kotlin ForegroundService continues capturing and transmitting to the ESP with
 *   zero React Native bridge chatter or unnecessary battery drain.
 * - When the user brings SyncBox back to foreground, restores UI preview streaming
 *   and reconciles runtime state with the native pipeline snapshot.
 */
export class AppLifecycleObserver {
  private subscription: { remove: () => void } | null = null;
  private lastState: AppStateStatus = AppState.currentState;

  start(hooks: LifecycleHooks): void {
    this.stop();
    this.subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const wasBackground =
        this.lastState === 'background' || this.lastState === 'inactive';
      this.lastState = nextState;

      if (nextState === 'background' || nextState === 'inactive') {
        void SyncBoxNative.setUiPreviewEnabledAsync(false, 0);
      } else if (nextState === 'active' && wasBackground) {
        const hz = hooks.getDesiredPreviewHz();
        void SyncBoxNative.setUiPreviewEnabledAsync(hz > 0, hz);
        hooks.onReturnedToForeground();
      }
    });
  }

  stop(): void {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
  }
}

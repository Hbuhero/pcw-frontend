import {createAction} from '@ngrx/store';

/** The session ended (sign-out or expiry). Every feature store and service resets on it. */
export const sessionEnded = createAction('[Session] Ended');

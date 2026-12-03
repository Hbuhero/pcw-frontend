import {Tone} from '../../shared/helpers/tone';

export interface NavChild {
  icon?: string;
  key: string;
  label: string;
  badge?: string | null;
  badgeTone?: Tone;
  /** Route path under `/` to navigate to when the child is selected. */
  route?: string;
}

export interface NavModule {
  key: string;
  label: string;
  icon: string;
  badge?: string | null;
  badgeTone?: Tone;
  children?: NavChild[] | null;
  /** Route path under `/` for a single-page module. Defaults to the module key. */
  route?: string;
}

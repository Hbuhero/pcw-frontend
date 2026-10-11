import {TranslationEffects} from "./entities/system-configurations/translation/translation.effects";
import {RegionEffects} from "./entities/system-configurations/administrative-area/region/region.effects";
import {DistrictEffects} from "./entities/system-configurations/administrative-area/district/district.effects";
import {WardEffects} from "./entities/system-configurations/administrative-area/ward/ward.effects";

import {SystemUserRoleEffects} from "./entities/system-configurations/system-user-role/system-user-role.effects";

import {StreetEffects} from "./entities/system-configurations/administrative-area/street/street.effects";
import {StoreItemEffects} from "./entities/store-item/store-item.effects";


export const effects = [
  TranslationEffects,
  RegionEffects,
  DistrictEffects,
  WardEffects,
  SystemUserRoleEffects,
  StreetEffects,
  StoreItemEffects
];

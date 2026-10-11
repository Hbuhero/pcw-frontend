
interface BaseFilter {
    fieldName: string;
    value1?: string;
    value2?: string;
    inValues?: string[];
    orderDirection?: 'ASC' | 'DESC';
}
interface WithNull extends BaseFilter {
    isNull: boolean;
    operation?: 'GT' | 'LT' | 'GTE' | 'LTE' | 'NE' | 'EQ' | 'ILK' | 'IN' | 'NIN' | 'LK' | 'ME' | 'MS' | 'BTN' | '';
}

interface WithoutNull extends BaseFilter {
    isNull?: boolean;
    operation: 'GT' | 'LT' | 'GTE' | 'LTE' | 'NE' | 'EQ' | 'ILK' | 'IN' | 'NIN' | 'LK' | 'ME' | 'MS' | 'BTN' | '';
}

export type MustHaveFilter =
    WithoutNull
    | WithNull;

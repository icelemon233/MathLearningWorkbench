import { STATUS_OPTIONS } from '@/shared/model/records';
import { AutoComplete, Input } from 'antd';
import type { AutoCompleteProps } from 'antd';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

export const DATE_FORMAT = 'YYYY-MM-DD';
const gradeOptions = [
  '小学一年级',
  '小学二年级',
  '小学三年级',
  '小学四年级',
  '小学五年级',
  '小学六年级',
  '七年级',
  '八年级',
  '九年级',
  '高一',
  '高二',
  '高三',
].map((value) => ({ value }));
export const statusOptions = STATUS_OPTIONS.map((option) => ({ ...option }));
export const trim = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
export const dateValue = (value?: string | null) => (value ? dayjs(value) : null);
export const dateText = (value?: Dayjs | null) => (value?.isValid() ? value.format(DATE_FORMAT) : '');
export const requiredText = (label: string) => [
  { required: true, whitespace: true, message: `请填写${label}` },
];
export const requiredChoice = (label: string) => [{ required: true, message: `请选择${label}` }];

export function GradeInput(props: AutoCompleteProps) {
  return (
    <AutoComplete
      {...props}
      options={gradeOptions}
      showSearch={{
        filterOption: (input, option) =>
          String(option?.value ?? '')
            .toLowerCase()
            .includes(input.trim().toLowerCase()),
      }}
    >
      <Input maxLength={40} placeholder="选择或填写年级，如：七年级" />
    </AutoComplete>
  );
}

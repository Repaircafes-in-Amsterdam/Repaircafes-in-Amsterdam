export type LabeledBucket = {
  id: string;
  label: string;
  value: number;
};

export type Stats = {
  numRepairCafes: number;
  periodMonths: number;
  periodDays: number;
  numEvents: number;
  frequencyBuckets: LabeledBucket[];
  dayBuckets: LabeledBucket[];
  dayTypeBuckets: LabeledBucket[];
  outsideOfficeHoursBuckets: LabeledBucket[];
  districtBuckets: LabeledBucket[];
};

# Parcel inventory

A guide to the **civic-data** repository and its `parcels` table.

## Getting started

> [!IMPORTANT]
> Import the **latest dataset** before running a query.

```js
const parcels = await load('civic-data');
console.log(parcels.length);
```

| Field | Type | Description |
| --- | --- | --- |
| id | Integer | Parcel number |
| locality | Text | Municipality |

- [x] Import data
- [ ] Check results

## Validation

> [!NOTE]
> Each parcel has a unique `id`.

> [!TIP]
> Start with a single municipality.

> [!WARNING]
> Check the coordinate system before merging data.

> [!CAUTION]
> Back up local changes before replacing the dataset.

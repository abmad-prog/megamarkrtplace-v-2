# Taxonomy sources

This folder holds the official references used to build the MEGA Marketplace
taxonomy. Nothing here touches the database, the app code or live ads.

## 1. Google Product Taxonomy (products and consumer goods)

| Field | Value |
| --- | --- |
| File | `google-product-taxonomy-2021-09-21.txt` |
| Version | 2021-09-21 (latest published English file) |
| Official URL | https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt |
| Download size | 482,896 bytes, 5,596 lines |
| Structure | `id - path` where the path uses `>` as separator |
| License | Google Product Taxonomy, CC BY 4.0. Free to use with attribution. |
| Used for | Products, electronics, fashion, home, appliances, tools, industrial, agriculture, pets, toys, media |

Only levels 1 and 2 of our tree are kept. The full deep product paths
(barcodes, food micro-composition, model numbers) are not imported.

## 2. Schema.org (services, real estate, jobs, courses, transport)

| Field | Value |
| --- | --- |
| URL | https://schema.org |
| Version | Living standard ("current") |
| License | CC BY-SA 3.0 |
| Used for | `RealEstateListing`, `Apartment`, `House`, `Landform`, `Store`, `Place`, `Room`, `Suite`, `VacationRental`, `Service` and its subtypes (`Plumber`, `Electrician`, `HousePainter`, `GeneralContractor`, `HVACBusiness`, `AutoRepair`, `Locksmith`, `BeautySalon`, `MovingCompany`), `JobPosting`, `Course`, `CourseInstance`, `LanguageSchool`, `DrivingSchool` |

Type reference pages:
- https://schema.org/RealEstateListing
- https://schema.org/Service
- https://schema.org/HomeAndConstructionBusiness
- https://schema.org/JobPosting
- https://schema.org/Course

## 3. Value format used in `source_ref`

```
google:916          → Google Product Taxonomy node id 916
schema:Apartment    → Schema.org type Apartment
```

`source_match` says how close our label is to the reference node:

| Value | Meaning |
| --- | --- |
| `exact` | Our English label is the exact Google node name |
| `nearest` | Our label is a marketplace-friendly name of the nearest Google node (same branch) |
| `equivalent` | Schema.org type that semantically matches the category |

## 4. Rebuild

```bash
python3 data/taxonomy/sources/build_taxonomy.py
```

The script reads the local Google file, rebuilds both outputs and runs its own
checks: unique ids, unique slugs, valid parents, non-empty names in the three
languages, and valid Google ids. UUIDs are UUIDv5 of the slug, so a rebuild
gives the same ids.

## 5. Attribution text

> Category names adapted from the Google Product Taxonomy (CC BY 4.0) and
> Schema.org (CC BY-SA 3.0).

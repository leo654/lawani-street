# 12 oz Disposable Hot Cup — Geometry Specification

## Scope

This is a dimension-led, unbranded hot-cup proxy based on the Solo 412WN-2050 12 oz disposable paper cup. It is not a Starbucks manufacturer drawing. The user-supplied [Dimensions.com measurements](https://www.dimensions.com/element/felt-fat-coffee-cup) describe a 12 oz Felt+Fat porcelain cup with a handle, so those dimensions were not transferred to the disposable cup body.

## Verified proxy dimensions

| Parameter | Value | Source status |
| --- | ---: | --- |
| Body height | 4.40 in / 111.8 mm | Manufacturer spec |
| Top diameter | 3.50 in / 88.9 mm | Manufacturer spec |
| Base diameter | 2.30 in / 58.4 mm | Manufacturer spec |
| Practical fill | 12 US fl oz / 355 mL | Manufacturer spec |
| Flush fill | 14.3 US fl oz / 423 mL | Manufacturer spec |
| Body material | Single-sided poly paper | Manufacturer spec |

The source also describes a smooth rolled rim. Source: [Dart / Solo 412WN-2050 product specification](https://fergusonprod.a.bigcontent.io/v1/static/7005443_6036951_specification).

## Estimated geometry details

| Parameter | Value | Notes |
| --- | ---: | --- |
| Paper wall thickness | 0.012 in / 0.305 mm | Estimated; not stated on the source sheet |
| Base panel thickness | 0.018 in / 0.457 mm | Estimated |
| Rolled-rim radius | 0.026 in / 0.660 mm | Estimated profile control |
| Lid height | 0.36 in / 9.14 mm | Estimated from the supplied lid sketches |
| Lid outside diameter | 3.66 in / 93.0 mm | Estimated snap-fit overhang |
| Lid plastic thickness | 0.035 in / 0.889 mm | Estimated |
| Sip opening | 0.43 × 0.105 in / 10.9 × 2.67 mm | Estimated slot |
| Sleeve vertical span | 1.42–2.93 in / 36.1–74.4 mm | Estimated placement |

The lid, paper seam, sleeve, and print are separate geometrical/material details. The printed bean-and-leaf mark is original placeholder artwork and is not a Starbucks logo.

## Geometry and runtime checks

- Rotational body and lid profiles use 192 radial segments.
- Rendered bounds: 3.66 × 4.76 × 3.66 in (92.96 × 120.90 × 92.96 mm).
- Mesh geometry contains 23,826 vertices in the current build. Position, normal, and UV attributes are finite, and all index values resolve to existing vertices.
- Body height, overall height, shell diameters, sampled wall thickness, lid overhang, and extruded lid-cap thickness checks pass.
- The rotational shell is generated from a single profile; the model is inspected through 3/4, front, side, top, lid, and base views.
- The live viewer exposes 3/4, front, side, top, lid-detail, and base-detail views with orbit and zoom controls.
- The PNG export captures the current camera view at the renderer's device-pixel ratio (capped at 2×).

The viewer does not run a triangle-level self-intersection or watertight-manifold test. These checks validate the implemented proxy geometry and viewer; they do not establish Starbucks-specific dimensions or pixel-perfect visual accuracy. Those require calibrated photographs or a measured physical sample.

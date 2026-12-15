export type Product = {
    slug: string;
    name: string;
    supply?: string;
    description: string;
    image?: string;
    imageFit?: "cover" | "contain";
    gallery?: string[];
};

export const products: Product[] = [
    {
        slug: "pipe",
        name: "Pipes",
        supply:
            "Carbon steel, stainless steel, mild steel, G.I. and more, from ¼″ to 24″ in all wall thicknesses and grades.",
        description:
            "Pipes convey liquids, gases and slurries, and are essential in water supply, oil and gas, chemical plants, HVAC and plumbing systems.",
        image: "/images/products/pipe/1.jpg",
        gallery: [
            "/images/products/pipe/1.jpg",
            "/images/products/pipe/2.jpg",
            "/images/products/pipe/3.jpg",
        ],
    },
    {
        slug: "pipe-fittings",
        name: "Pipe Fittings",
        supply:
            "Elbows, tees, reducers, couplings, unions, crosses, caps, plugs, nipples and bends in forged, butt-weld, socket-weld and threaded types, from ¼″ to 24″.",
        description:
            "Fittings connect, redirect, branch, resize or terminate the flow in a piping system, in steel, copper, brass, PVC, CPVC, HDPE and cast iron.",
        image: "/images/products/pipe-fittings/2.jpg",
        gallery: ["/images/products/pipe-fittings/2.jpg"],
    },
    {
        slug: "flanges",
        name: "Flanges",
        supply:
            "Weld neck, slip-on, socket weld, lap joint, threaded, blind, reducing, expander, orifice, spectacle blind and long weld neck flanges.",
        description:
            "Flanges join pipes, valves, pumps and equipment. They are bolted together and sealed with a gasket, which makes assembly, inspection and cleaning easy.",
        image: "/images/products/flanges/1.jpg",
        gallery: [
            "/images/products/flanges/1.jpg",
            "/images/products/flanges/2.jpg",
            "/images/products/flanges/3.jpg",
        ],
    },
    {
        slug: "valves",
        name: "Valves",
        supply:
            "Gate, globe, ball, butterfly, check (non-return), plug, diaphragm, pressure relief (safety), pinch and needle valves.",
        description:
            "Valves start, stop, regulate or direct the flow of liquids, gases and slurries in a piping system.",
        image: "/images/products/valves/2.jpg",
        gallery: [
            "/images/products/valves/2.jpg",
            "/images/products/valves/3.jpg",
        ],
    },
    {
        slug: "control-valves",
        name: "Control Valves",
        description:
            "Control valves regulate flow rate, pressure, temperature or liquid level by varying the size of the flow passage, adjusting automatically from a controller's signal.",
        image: "/images/products/control-valves.jpg",
    },
    {
        slug: "packing-material",
        name: "Packing Material",
        supply:
            "Graphite, PTFE (Teflon), carbon fiber, metallic and non-asbestos fiber packing in all grades.",
        description:
            "Packing seals the space between a valve stem or pump shaft and its housing, preventing leakage while still allowing movement.",
        image: "/images/products/packing-material.png",
        imageFit: "contain",
    },
    {
        slug: "structure-material",
        name: "Structure Material",
        description:
            "Structural materials bear loads and give strength and stability to buildings, pipelines, machines and other structures.",
        image: "/images/products/structure-material.jpg",
    },
    {
        slug: "gauges",
        name: "Gauges",
        description:
            "Gauges measure and indicate pressure, level, thickness or diameter, helping keep operations accurate, safe and under quality control.",
        image: "/images/products/gauges.png",
    },
    {
        slug: "industrial-equipments",
        name: "Industrial Equipments",
        description: "Industrial equipment and related supplies.",
    },
];
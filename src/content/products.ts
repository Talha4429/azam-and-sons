export type ProductType = {
    name: string;
    description?: string;
    examples?: string[];
    items?: { name: string; description: string }[];
};

export type Product = {
    slug: string;
    name: string;
    supply?: string;
    description: string;
    image?: string;
    imageFit?: "cover" | "contain";
    gallery?: string[];
    typesHeading?: string;
    types?: ProductType[];
    summary?: string[];
};

export const products: Product[] = [
    {
        slug: "pipe",
        name: "Pipes",
        supply:
            "Carbon steel, stainless steel, mild steel, G.I. and more, from ½″ to 24″ in all wall thicknesses and grades.",
        description:
            "Pipes convey liquids, gases and slurries, and are essential in water supply, oil and gas, chemical plants, HVAC and plumbing systems.",
        image: "/images/products/pipe/1.jpg",
        gallery: [
            "/images/products/pipe/1.jpg",
            "/images/products/pipe/2.jpg",
            "/images/products/pipe/3.jpg",
        ],
        typesHeading: "Types of pipes",
        types: [
            {
                name: "Cast Iron Pipes",
                description:
                    "Common in drainage and sewage systems. Strong, durable, but heavy and prone to corrosion.",
            },
            {
                name: "Steel Pipes",
                items: [
                    {
                        name: "Galvanized Iron (GI) Pipes",
                        description:
                            "Coated with zinc to resist rust, used in water supply lines.",
                    },
                    {
                        name: "Mild Steel (MS) Pipes",
                        description: "Widely used in industrial applications.",
                    },
                    {
                        name: "Stainless Steel Pipes",
                        description:
                            "Resistant to corrosion, used in chemical, food, and pharmaceutical industries.",
                    },
                ],
            },
            {
                name: "Copper Pipes",
                description:
                    "Durable, corrosion-resistant, commonly used in hot and cold water systems. Excellent for hot and cold water supply. Resistant to corrosion and long-lasting, but costly.",
            },
            {
                name: "Plastic Pipes",
                items: [
                    {
                        name: "PVC (Polyvinyl Chloride) Pipes",
                        description:
                            "Lightweight, corrosion-resistant, widely used for cold-water supply and drainage.",
                    },
                    {
                        name: "CPVC (Chlorinated PVC) Pipes",
                        description: "Can handle both hot and cold water.",
                    },
                    {
                        name: "UPVC (Unplasticized PVC) Pipes",
                        description:
                            "Stronger version of PVC, used in water supply and irrigation.",
                    },
                    {
                        name: "HDPE (High-Density Polyethylene) Pipes",
                        description:
                            "Flexible, durable, used in gas, water, and agricultural supply systems.",
                    },
                    {
                        name: "PEX (Cross-linked Polyethylene) Pipes",
                        description:
                            "Popular in modern plumbing for hot/cold water and underfloor heating.",
                    },
                ],
            },
            {
                name: "Concrete Pipes",
                items: [
                    {
                        name: "Plain Concrete Pipes",
                        description:
                            "Used for low-pressure applications like drainage.",
                    },
                    {
                        name: "Reinforced Concrete Pipes (RCC Pipes)",
                        description:
                            "Strong, used for high-pressure water, sewage, and culverts.",
                    },
                ],
            },
        ],
        summary: [
            "Metal pipes → Strong & durable, but heavy/costly.",
            "Plastic pipes → Lightweight, cheap, versatile.",
            "Concrete & clay pipes → Mostly for sewage & drainage.",
            "AC pipes → Rare today (health hazards).",
        ],
    },
    {
        slug: "pipe-fittings",
        name: "Pipe Fittings",
        supply:
            "Elbows, tees, reducers, couplings, unions, crosses, caps, plugs, nipples and bends in forged, butt-weld, socket-weld and threaded types, from ¼″ to 24″.",
        description:
            "Fittings connect, redirect, branch, resize or terminate the flow in a piping system, in steel, copper, brass, PVC, CPVC, HDPE and cast iron.",
        image: "/images/products/pipe-fittings/1.jpg",
        gallery: [
            "/images/products/pipe-fittings/1.jpg",
            "/images/products/pipe-fittings/2.jpg",
        ],
        typesHeading: "Types of pipe fittings",
        types: [
            {
                name: "Elbow",
                description:
                    "Used to change the direction of flow. Common angles: 45°, 90°, 180°. Available as short-radius and long-radius types.",
            },
            {
                name: "Tee",
                description:
                    "Has one inlet and two outlets (T-shape). Used to branch the pipeline.",
                items: [
                    {
                        name: "Equal Tee",
                        description: "All openings same size.",
                    },
                    {
                        name: "Reducing Tee",
                        description: "One outlet smaller.",
                    },
                ],
            },
            {
                name: "Reducer",
                description: "Connects pipes of different diameters.",
                items: [
                    {
                        name: "Concentric Reducer",
                        description: "Centerlines of pipes are the same.",
                    },
                    {
                        name: "Eccentric Reducer",
                        description:
                            "Centerlines are offset (to prevent air pockets in horizontal pipes).",
                    },
                ],
            },
            {
                name: "Coupling",
                description: "Used to join two pipes together.",
                examples: [
                    "Full Coupling",
                    "Half Coupling",
                    "Reducing Coupling",
                ],
            },
            {
                name: "Union",
                description:
                    "Similar to a coupling but allows quick disconnection (maintenance-friendly).",
            },
            {
                name: "Cross (Four-way fitting)",
                description:
                    "Has one inlet and three outlets (like a “+”). Used in fire-fighting systems, sprinklers, and irrigation.",
            },
            {
                name: "Cap / Plug",
                description: "Used to close or terminate the end of a pipe.",
            },
            {
                name: "Nipple",
                description:
                    "Short length of pipe with male threads on both ends. Used for small-length connections.",
            },
            {
                name: "Bend",
                description:
                    "Like an elbow but has a larger radius for smooth flow (less pressure drop).",
            },
            {
                name: "Valve (Technically a fitting)",
                description: "Controls the flow of liquid/gas.",
                examples: [
                    "Gate Valve",
                    "Ball Valve",
                    "Globe Valve",
                    "Butterfly Valve",
                    "Check Valve",
                ],
            },
        ],
        summary: [
            "Pipe fittings are essential for creating an efficient piping system. They allow direction change, branching, reducing/increasing size, joining, and controlling flow.",
        ],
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
        typesHeading: "Types of flanges",
        types: [
            {
                name: "Weld Neck Flange",
                description:
                    "Has a long tapered hub. Welded to the pipe at the neck for high strength and smooth flow. Best for high-pressure and high-temperature applications.",
            },
            {
                name: "Slip-On Flange",
                description:
                    "Pipe is inserted into the flange before welding. Easier to align than weld neck but not as strong. Common in low-pressure piping.",
            },
            {
                name: "Socket Weld Flange",
                description:
                    "Pipe is inserted into a socket inside the flange and fillet welded. Provides good strength but mainly for small-diameter, high-pressure pipes.",
            },
            {
                name: "Lap Joint Flange",
                description:
                    "Used with a stub end. The flange itself does not contact the fluid. Allows easy dismantling → ideal for systems that need frequent inspection/cleaning.",
            },
            {
                name: "Threaded (Screwed) Flange",
                description:
                    "Connected to the pipe using threads (no welding needed). Suitable for low-pressure and non-critical applications.",
            },
            {
                name: "Blind Flange",
                description:
                    "A solid disk used to close the end of a pipe or nozzle. Provides access for inspection/maintenance. Withstands high pressure.",
            },
            {
                name: "Reducing Flange",
                description:
                    "Used to connect different pipe sizes. Acts as a flange and reducer in one piece.",
            },
            {
                name: "Expander Flange",
                description:
                    "Increases pipe bore size (opposite of reducing flange). Useful when pipe size changes at equipment connections.",
            },
            {
                name: "Orifice Flange",
                description:
                    "Has holes for orifice plates and pressure taps. Used for measuring flow rate of fluids.",
            },
            {
                name: "Spectacle Blind Flange",
                description:
                    "A pair of flanges shaped like spectacles (one open, one closed). Used in pipelines where flow needs to be periodically stopped.",
            },
            {
                name: "Long Weld Neck Flange",
                description:
                    "Similar to weld neck but with a longer hub. Often used in vessels, columns, and high-pressure equipment.",
            },
        ],
        summary: [
            "High strength & pressure: Weld Neck, Blind, Socket Weld.",
            "Low pressure & easy removal: Slip-On, Threaded, Lap Joint.",
            "Special purposes: Orifice (flow measurement), Reducing/Expander (size change), Spectacle Blind (flow control).",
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
        typesHeading: "Types of valves",
        types: [
            {
                name: "Gate Valve",
                description:
                    "Function: Used for on/off control (fully open or fully closed). Has a sliding gate (wedge) that blocks or allows flow. Not suitable for throttling. Common in water supply, oil, and gas pipelines.",
            },
            {
                name: "Globe Valve",
                description:
                    "Function: Used for throttling (flow regulation) and shutoff. Has a disk that moves up and down against the flow. Higher pressure drop compared to gate valves. Common in cooling water, fuel, and chemical systems.",
            },
            {
                name: "Ball Valve",
                description:
                    "Function: Quick shutoff, quarter-turn operation (90°). Uses a spherical ball with a hole through it. Provides tight sealing, easy operation. Common in gas lines, water systems, and compressed air.",
            },
            {
                name: "Butterfly Valve",
                description:
                    "Function: Used for on/off and throttling. Has a disc that rotates (quarter-turn) inside the pipe. Lightweight, compact, and cost-effective. Common in water supply, HVAC, and fire protection.",
            },
            {
                name: "Check Valve (Non-Return Valve)",
                description:
                    "Function: Allows flow in one direction only (prevents backflow). Operates automatically (no hand operation). Common in pumps, water systems, and compressors.",
            },
            {
                name: "Plug Valve",
                description:
                    "Function: Similar to ball valve, quarter-turn operation. Uses a cylindrical or conical plug with a hole. Good for quick operation but less efficient for throttling.",
            },
            {
                name: "Diaphragm Valve",
                description:
                    "Function: Uses a flexible diaphragm to control flow. Suitable for corrosive and slurry fluids. Common in chemical and pharmaceutical industries.",
            },
            {
                name: "Pressure Relief (Safety) Valve",
                description:
                    "Function: Automatically releases pressure when it exceeds a set limit. Essential for boilers, compressors, and pressure vessels.",
            },
            {
                name: "Pinch Valve",
                description:
                    "Function: Uses a pinching mechanism on a flexible tube to stop/allow flow. Excellent for slurries, corrosive, and abrasive fluids.",
            },
            {
                name: "Needle Valve",
                description:
                    "Function: Used for precise flow control (fine adjustments). Small size, common in instrumentation and fuel systems.",
            },
        ],
        summary: [
            "On/Off Valves: Gate, Ball, Plug, Butterfly.",
            "Flow Regulation (Throttling): Globe, Needle, Butterfly, Diaphragm.",
            "Automatic Control: Check, Safety/Relief, Pinch.",
        ],
    },
    {
        slug: "control-valves",
        name: "Control Valves",
        description:
            "Control valves regulate flow rate, pressure, temperature or liquid level by varying the size of the flow passage, adjusting automatically from a controller's signal.",
        image: "/images/products/control-valves/1.jpg",
        gallery: [
            "/images/products/control-valves/1.jpg",
            "/images/products/control-valves/2.jpg",
        ],
        typesHeading: "Components & types of control valves",
        types: [
            {
                name: "Valve Body",
                description: "The casing that holds the internal parts.",
            },
            {
                name: "Actuator",
                description:
                    "The device that moves the valve plug/disc (can be pneumatic, hydraulic, or electric).",
            },
            {
                name: "Positioner",
                description:
                    "Ensures the valve opens to the exact position according to the control signal.",
            },
            {
                name: "Plug/Disc",
                description:
                    "Controls the flow by moving up/down or rotating.",
            },
            {
                name: "Linear Motion Control Valves",
                examples: [
                    "Globe Valve (most common for control)",
                    "Diaphragm Valve",
                    "Pinch Valve",
                ],
            },
            {
                name: "Rotary Motion Control Valves",
                examples: [
                    "Butterfly Valve",
                    "Ball Valve",
                    "Plug Valve",
                ],
            },
            {
                name: "Functions of a Control Valve",
                description:
                    "Maintain flow rate. Control system pressure. Regulate temperature (by controlling steam/water flow). Maintain liquid level in tanks.",
            },
            {
                name: "Examples of Use",
                description:
                    "In a boiler system, a control valve regulates steam flow to maintain pressure. In a chemical plant, it controls acid flow into a reactor. In water treatment, it regulates chlorine dosing.",
            },
        ],
        summary: [
            "A control valve is the “muscle” of an automatic control system, it adjusts flow based on signals from a controller to keep process variables (pressure, flow, temperature, level) at their set values.",
        ],
    },
    {
        slug: "packing-material",
        name: "Packing Material",
        supply:
            "Graphite, PTFE (Teflon), carbon fiber, metallic and non-asbestos fiber packing in all grades.",
        description:
            "Packing seals the space between a valve stem or pump shaft and its housing, preventing leakage while still allowing movement.",
        image: "/images/products/packing-material/1.jpg",
        gallery: [
            "/images/products/packing-material/1.jpg",
            "/images/products/packing-material/2.jpg",
        ],
        typesHeading: "Types of packing material",
        types: [
            {
                name: "Asbestos Packing",
                description:
                    "Made from asbestos fibers, sometimes impregnated with lubricants or graphite. Good heat resistance, but rarely used now because asbestos is hazardous.",
            },
            {
                name: "Graphite Packing",
                description:
                    "Made from flexible or braided graphite. Excellent heat resistance (up to 450–650 °C). Chemically resistant → used in high-temperature, high-pressure steam, and chemical services.",
            },
            {
                name: "PTFE (Teflon) Packing",
                description:
                    "Made from Polytetrafluoroethylene (PTFE). Excellent chemical resistance and low friction. Suitable for corrosive fluids but not for very high temperatures.",
            },
            {
                name: "Carbon Fiber Packing",
                description:
                    "Braided carbon fiber, sometimes with graphite. High strength, good thermal conductivity, and chemical resistance. Used in pumps and valves for chemicals, steam, and hot water.",
            },
            {
                name: "Metallic Packing",
                description:
                    "Made from soft metals like lead, aluminum, or copper. Can withstand very high pressure and temperature. Rarely used today, replaced by graphite and advanced composites.",
            },
            {
                name: "Non-Asbestos Fiber Packing",
                description:
                    "Made from synthetic fibers (aramid, acrylic, Kevlar®) with lubricants. Environmentally safe alternative to asbestos. Used in general service applications.",
            },
            {
                name: "Requirements of Good Packing Material",
                description:
                    "Should provide tight sealing against leakage. Must withstand operating temperature and pressure. Resistant to corrosion and chemical attack. Low friction → so valve stem or shaft can move smoothly. Durable with long service life.",
            },
            {
                name: "Applications",
                items: [
                    {
                        name: "Valves",
                        description: "To seal around valve stems.",
                    },
                    {
                        name: "Pumps",
                        description: "To seal around rotating shafts.",
                    },
                    {
                        name: "Mixers & Agitators",
                        description:
                            "To prevent leakage in chemical processing.",
                    },
                ],
            },
        ],
        summary: [
            "Packing materials (Graphite, PTFE, Carbon fiber, Non-asbestos, Metallic, etc.) are sealing elements used in valves and pumps to prevent leakage, selected based on temperature, pressure, and chemical compatibility.",
        ],
    },
    {
        slug: "structure-material",
        name: "Structure Material",
        description:
            "Structural materials bear loads and give strength and stability to buildings, pipelines, machines and other structures.",
        image: "/images/products/structure-material/1.jpg",
        gallery: [
            "/images/products/structure-material/1.jpg",
            "/images/products/structure-material/2.jpg",
        ],
        typesHeading: "Types of structural materials",
        types: [
            {
                name: "Metals",
                items: [
                    {
                        name: "Steel",
                        description:
                            "Strong, tough, ductile. Widely used in construction (beams, columns, pipelines, bridges). Types: Carbon steel, Alloy steel, Stainless steel.",
                    },
                    {
                        name: "Aluminum",
                        description:
                            "Lightweight, corrosion-resistant. Used in aircraft, ships, and lightweight structures.",
                    },
                    {
                        name: "Cast Iron",
                        description:
                            "Brittle but good in compression. Used in pipes, machine bases, and manholes.",
                    },
                    {
                        name: "Copper & Alloys (Brass, Bronze)",
                        description:
                            "High corrosion resistance, electrical/thermal conductivity. Used in roofing, plumbing, and electrical systems.",
                    },
                ],
            },
            {
                name: "Concrete & Masonry",
                items: [
                    {
                        name: "Reinforced Concrete (RCC)",
                        description:
                            "Concrete + steel reinforcement → high strength in compression and tension. Used in bridges, buildings, dams.",
                    },
                    {
                        name: "Pre-stressed Concrete",
                        description:
                            "Steel tendons placed under tension before loading. Used in long-span bridges and heavy structures.",
                    },
                    {
                        name: "Brick & Stone",
                        description:
                            "Traditional construction materials. Good in compression but weak in tension.",
                    },
                ],
            },
            {
                name: "Polymers (Plastics)",
                items: [
                    {
                        name: "PVC, HDPE, Polypropylene",
                        description:
                            "Lightweight, corrosion-resistant. Used in piping, roofing sheets, and insulation.",
                    },
                    {
                        name: "Composites (FRP – Fiber Reinforced Plastic)",
                        description:
                            "Strong, lightweight, chemical-resistant. Used in aerospace, chemical plants, and modern construction.",
                    },
                ],
            },
            {
                name: "Timber (Wood)",
                description:
                    "Naturally available, easy to work with. Used in housing, furniture, and flooring. Modern engineered wood (plywood, MDF, LVL) improves strength and durability.",
            },
            {
                name: "Advanced Materials",
                items: [
                    {
                        name: "Ceramics",
                        description:
                            "High heat resistance, used in furnaces and tiles.",
                    },
                    {
                        name: "Glass",
                        description:
                            "Transparent, brittle, used in buildings and facades.",
                    },
                    {
                        name: "Nanomaterials & Smart Materials",
                        description:
                            "Emerging structural materials for aerospace and high-tech construction.",
                    },
                ],
            },
            {
                name: "Key Properties of Structural Materials",
                description:
                    "Strength (withstand load without failure). Stiffness (resistance to deformation). Durability (resist wear, weather, corrosion). Density/Weight (affects load and handling). Cost-effectiveness.",
            },
        ],
        summary: [
            "Structural materials include metals (steel, aluminum), concrete, masonry, polymers, timber, ceramics, glass, and composites. Each material is chosen based on its strength, durability, cost, and suitability for the intended application.",
        ],
    },
    {
        slug: "gauges",
        name: "Gauges",
        description:
            "Gauges measure and indicate pressure, level, thickness or diameter, helping keep operations accurate, safe and under quality control.",
        image: "/images/products/gauges/1.jpg",
        gallery: [
            "/images/products/gauges/1.jpg",
            "/images/products/gauges/2.jpg",
        ],
        typesHeading: "Types of gauges",
        types: [
            {
                name: "Based on Measurement Purpose",
                items: [
                    {
                        name: "Pressure Gauges",
                        description:
                            "Measure fluid pressure inside pipelines, tanks, and systems. Example: Bourdon Tube Gauge (most common), digital pressure gauge. Used in boilers, pumps, hydraulic systems.",
                    },
                    {
                        name: "Temperature Gauges",
                        description:
                            "Measure temperature of fluids, surfaces, or systems. Types: Mercury-in-glass, Bimetallic strip, Digital sensors. Used in engines, HVAC, and process industries.",
                    },
                    {
                        name: "Level Gauges",
                        description:
                            "Show liquid level inside tanks and vessels. Types: Sight glass, Magnetic level gauge, Ultrasonic gauge.",
                    },
                    {
                        name: "Flow Gauges (Flow Meters)",
                        description:
                            "Measure the rate of flow of liquids or gases. Examples: Rotameter, Turbine flow meter.",
                    },
                ],
            },
            {
                name: "Based on Dimensional Measurement (Workshop Gauges)",
                items: [
                    {
                        name: "Vernier Caliper",
                        description:
                            "Measures length, diameter, and depth with precision (0.02 mm).",
                    },
                    {
                        name: "Micrometer Gauge",
                        description:
                            "Measures very small dimensions (0.01 mm accuracy). Used for shafts, wires, thin sheets.",
                    },
                    {
                        name: "Dial Gauge (Dial Indicator)",
                        description:
                            "Measures small deviations in alignment, flatness, or roundness.",
                    },
                    {
                        name: "Feeler Gauge",
                        description:
                            "A set of thin blades used to measure small gaps or clearance between parts.",
                    },
                    {
                        name: "Plug Gauge",
                        description:
                            "Used to check hole diameter (Go & No-Go type).",
                    },
                    {
                        name: "Ring Gauge",
                        description:
                            "Used to check external diameter of shafts.",
                    },
                    {
                        name: "Snap Gauge",
                        description:
                            "Quickly checks shaft diameters or thickness.",
                    },
                    {
                        name: "Thread Gauge",
                        description:
                            "Measures pitch and angle of screw threads.",
                    },
                ],
            },
            {
                name: "Functions of Gauges",
                description:
                    "Ensure safety (pressure, temperature). Maintain accuracy in machining (dimensional gauges). Check product quality in manufacturing. Control process variables in industries.",
            },
        ],
        summary: [
            "Industrial gauges: Pressure, Temperature, Level, Flow.",
            "Workshop gauges: Vernier, Micrometer, Dial, Feeler, Plug, Ring, Snap, Thread.",
        ],
    },
    {
        slug: "industrial-equipments",
        name: "Industrial Equipments",
        description: "Industrial equipment and related supplies.",
        image: "/images/products/industrial-equipments/material-handling.jpg",
        gallery: [
            "/images/products/industrial-equipments/material-handling.jpg",
            "/images/products/industrial-equipments/manufacturing.jpg",
            "/images/products/industrial-equipments/process.jpg",
            "/images/products/industrial-equipments/power-utility.jpg",
            "/images/products/industrial-equipments/measurement-control.jpg",
            "/images/products/industrial-equipments/safety.jpg",
        ],
        typesHeading: "Equipment types",
        types: [
            {
                name: "Material Handling Equipment",
                description: "Used to move, lift, and store materials.",
                examples: [
                    "Cranes",
                    "Forklifts",
                    "Conveyors",
                    "Hoists",
                    "Elevators",
                ],
            },
            {
                name: "Manufacturing & Production Equipment",
                description: "Machines that shape, cut, or assemble products.",
                examples: [
                    "Lathes",
                    "Milling machines",
                    "CNC machines",
                    "Welding machines",
                    "Injection molding machines",
                ],
            },
            {
                name: "Process Equipment",
                description:
                    "Used in industries like chemical, oil & gas, food processing, and pharmaceuticals.",
                examples: [
                    "Boilers",
                    "Heat exchangers",
                    "Reactors",
                    "Distillation columns",
                    "Evaporators",
                    "Pumps",
                    "Compressors",
                ],
            },
            {
                name: "Power & Utility Equipment",
                description:
                    "Provides power, heating, cooling, and compressed air to industries.",
                examples: [
                    "Generators",
                    "Turbines",
                    "Chillers",
                    "Air compressors",
                ],
            },
            {
                name: "Measurement & Control Equipment",
                description: "Monitors and controls industrial processes.",
                examples: [
                    "Pressure gauges",
                    "Flow meters",
                    "Control valves",
                    "Sensors",
                    "PLCs (Programmable Logic Controllers)",
                ],
            },
            {
                name: "Safety Equipment",
                description: "Protects workers and machinery.",
                examples: [
                    "Fire extinguishers",
                    "Safety alarms",
                    "PPE (helmets, gloves, goggles)",
                    "Emergency showers",
                ],
            },
            {
                name: "Packaging Equipment",
                description: "Used to pack and label products.",
                examples: [
                    "Wrapping machines",
                    "Labeling machines",
                    "Sealing machines",
                ],
            },
        ],
    },
];
import * as React from "react";
import { Icon, mergeStyleSets, IconButton } from "@fluentui/react";
import { IConfigurationItem, ICIRelationship, CIType } from "../../data/models";
import { CIRelationshipTraverser, ICIGraphNode, } from "../../utils/CIRelationshipTraversal";
export interface ICIRelationshipGraphProps {
    rootCI: IConfigurationItem;
    relationships: ICIRelationship[];
    relatedCIs: IConfigurationItem[];
    maxDepth?: number;
    onCIClick?: (ci: IConfigurationItem) => void;
}
const styles = mergeStyleSets({
    container: {
        position: "relative",
        width: "100%",
        height: "400px",
        overflow: "hidden",
        backgroundColor: "#faf9f8",
        border: "1px solid #edebe9",
        borderRadius: "4px",
    },
    svgLayer: {
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
    },
    node: {
        position: "absolute",
        width: 140,
        height: 60,
        backgroundColor: "white",
        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
        borderRadius: "4px",
        display: "flex",
        alignItems: "center",
        padding: "0 10px",
        cursor: "pointer",
        border: "1px solid transparent",
        selectors: {
            "&:hover": {
                borderColor: "#0078d4",
                boxShadow: "0 4px 8px rgba(0,0,0,0.15)",
                zIndex: 10,
            },
        },
        transform: "translate(-50%, -50%)",
        transition: "all 0.2s ease",
    },
    nodeRoot: {
        border: "2px solid #0078d4",
        backgroundColor: "#eff6fc",
    },
    icon: {
        fontSize: 24,
        marginRight: 10,
        height: 24,
        width: 24,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
    },
    label: {
        fontWeight: 600,
        fontSize: 12,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
        maxWidth: 100,
    },
    subLabel: {
        fontSize: 10,
        color: "#605e5c",
    },
    controls: {
        position: "absolute",
        bottom: 10,
        right: 10,
        display: "flex",
        flexDirection: "column",
        gap: 5,
        backgroundColor: "white",
        padding: 5,
        borderRadius: 4,
        boxShadow: "0 0 4px rgba(0,0,0,0.2)",
        zIndex: 100,
    },
});
interface IPoint {
    x: number;
    y: number;
}
interface IGraphNode extends ICIGraphNode {
    x: number;
    y: number;
}
export const CIRelationshipGraph: React.FC<ICIRelationshipGraphProps> = (props) => {
    const { rootCI, relationships, relatedCIs, maxDepth = 2, onCIClick } = props;
    const { nodes, edges } = React.useMemo(() => {
        const traverser = new CIRelationshipTraverser();
        const ciLookup = new Map<string, IConfigurationItem>();
        ciLookup.set(rootCI.id, rootCI);
        relatedCIs.forEach((ci) => ciLookup.set(ci.id, ci));
        const traversal = traverser.buildGraph(rootCI.id, rootCI, relationships, ciLookup, maxDepth);
        const WIDTH = 600;
        const HEIGHT = 400;
        const CENTER_X = WIDTH / 2;
        const CENTER_Y = HEIGHT / 2;
        const ROOT_Y = CENTER_Y;
        const UPSTREAM_Y = 80;
        const DOWNSTREAM_Y = 320;
        const upstream = traversal.nodes.filter((n) => n.direction === "upstream");
        const downstream = traversal.nodes.filter((n) => n.direction === "downstream" && n.depth > 0);
        const positionedNodes: IGraphNode[] = [];
        const positionedEdges: {
            start: IPoint;
            end: IPoint;
            label: string;
        }[] = [];
        positionedNodes.push({
            ...traversal.nodes.find((n) => n.ci.id === rootCI.id)!,
            x: CENTER_X,
            y: ROOT_Y,
        });
        const upSpread = Math.min(600, upstream.length * 160);
        upstream.forEach((node, i) => {
            const x = upstream.length === 1
                ? CENTER_X
                : CENTER_X - ((upstream.length - 1) * 160) / 2 + i * 160;
            positionedNodes.push({ ...node, x, y: UPSTREAM_Y });
            positionedEdges.push({
                start: { x, y: UPSTREAM_Y + 30 },
                end: { x: CENTER_X, y: ROOT_Y - 30 },
                label: node.relationship?.relationshipType || "",
            });
        });
        downstream.forEach((node, i) => {
            const x = downstream.length === 1
                ? CENTER_X
                : CENTER_X - ((downstream.length - 1) * 160) / 2 + i * 160;
            positionedNodes.push({ ...node, x, y: DOWNSTREAM_Y });
            positionedEdges.push({
                start: { x: CENTER_X, y: ROOT_Y + 30 },
                end: { x, y: DOWNSTREAM_Y - 30 },
                label: node.relationship?.relationshipType || "",
            });
        });
        return { nodes: positionedNodes, edges: positionedEdges };
    }, [rootCI, relationships, relatedCIs, maxDepth]);
    const getCIIcon = (type: CIType): string => {
        switch (type) {
            case CIType.Server:
                return "Server";
            case CIType.Application:
                return "AppIconDefaultList";
            case CIType.Service:
                return "CloudImportExport";
            case CIType.Device:
                return "Devices";
            default:
                return "Settings";
        }
    };
    const [transform, setTransform] = React.useState({ x: 0, y: 0, k: 1 });
    const [isDragging, setIsDragging] = React.useState(false);
    const lastMouse = React.useRef({ x: 0, y: 0 });
    const containerRef = React.useRef<HTMLDivElement>(null);
    const handleWheel = (e: React.WheelEvent) => {
        e.stopPropagation();
        e.preventDefault();
        const delta = -e.deltaY * 0.001;
        const newScale = Math.min(Math.max(0.5, transform.k + delta), 3);
        setTransform((prev) => ({ ...prev, k: newScale }));
    };
    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        lastMouse.current = { x: e.clientX, y: e.clientY };
    };
    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging)
            return;
        const dx = e.clientX - lastMouse.current.x;
        const dy = e.clientY - lastMouse.current.y;
        lastMouse.current = { x: e.clientX, y: e.clientY };
        setTransform((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    };
    const handleMouseUp = () => {
        setIsDragging(false);
    };
    const resetTransform = () => setTransform({ x: 0, y: 0, k: 1 });
    return (<div className={styles.container} ref={containerRef} onWheel={handleWheel} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp} style={{ cursor: isDragging ? "grabbing" : "grab" }}>
      <div style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            transformOrigin: "center center",
            width: "100%",
            height: "100%",
            position: "absolute",
            top: 0,
            left: 0,
            transition: isDragging ? "none" : "transform 0.1s ease-out",
        }}>
        <svg className={styles.svgLayer} viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%" }}>
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#c8c6c4"/>
            </marker>
          </defs>
          {edges.map((edge, i) => (<g key={i}>
              <line x1={edge.start.x} y1={edge.start.y} x2={edge.end.x} y2={edge.end.y} stroke="#c8c6c4" strokeWidth="2" markerEnd="url(#arrowhead)"/>
              <rect x={(edge.start.x + edge.end.x) / 2 - 20} y={(edge.start.y + edge.end.y) / 2 - 10} width={40} height={20} fill="white" opacity="0.8"/>
              <text x={(edge.start.x + edge.end.x) / 2} y={(edge.start.y + edge.end.y) / 2 + 5} textAnchor="middle" fontSize="10" fill="#605e5c">
                {edge.label}
              </text>
            </g>))}
        </svg>
        {nodes.map((node) => (<div key={node.ci.id} className={`${styles.node} ${node.depth === 0 ? styles.nodeRoot : ""}`} style={{
                left: `${(node.x / 600) * 100}%`,
                top: `${(node.y / 400) * 100}%`,
            }} onClick={(e) => {
                e.stopPropagation();
                if (onCIClick)
                    onCIClick(node.ci);
            }} onMouseDown={(e) => e.stopPropagation()}>
            <Icon iconName={getCIIcon(node.ci.type)} className={styles.icon}/>
            <div>
              <div className={styles.label} title={node.ci.name}>
                {node.ci.name}
              </div>
              <div className={styles.subLabel}>{node.ci.ciNumber}</div>
            </div>
          </div>))}
      </div>

      <div className={styles.controls}>
        <IconButton iconProps={{ iconName: "Add" }} onClick={() => setTransform((prev) => ({
            ...prev,
            k: Math.min(prev.k + 0.2, 3),
        }))} title="Zoom In"/>
        <IconButton iconProps={{ iconName: "Remove" }} onClick={() => setTransform((prev) => ({
            ...prev,
            k: Math.max(prev.k - 0.2, 0.5),
        }))} title="Zoom Out"/>
        <IconButton iconProps={{ iconName: "Refresh" }} onClick={resetTransform} title="Reset"/>
      </div>
    </div>);
};
export default CIRelationshipGraph;

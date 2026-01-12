import { IConfigurationItem, ICIRelationship, ICIRelationshipExpanded, RelationshipType } from '../data/models';
import * as strings from 'SupportHubWebPartStrings';
export interface ICIGraphNode {
    ci: IConfigurationItem;
    depth: number;
    direction: 'upstream' | 'downstream';
    relationship?: ICIRelationship;
    parentId?: string;
}
export interface IGraphTraversalResult {
    nodes: ICIGraphNode[];
    edges: Array<{
        sourceId: string;
        targetId: string;
        relationship: ICIRelationship;
    }>;
}
export class CIRelationshipTraverser {
    public traverseUpstream(rootCIId: string, relationships: ICIRelationship[], ciLookup: Map<string, IConfigurationItem>, maxDepth: number = 2): ICIGraphNode[] {
        const visited = new Set<string>();
        const result: ICIGraphNode[] = [];
        const queue: Array<{
            ciId: string;
            depth: number;
            parentId?: string;
            rel?: ICIRelationship;
        }> = [];
        const initialRelationships = relationships.filter(r => r.targetCIId === rootCIId);
        for (const rel of initialRelationships) {
            queue.push({ ciId: rel.sourceCIId, depth: 1, parentId: rootCIId, rel });
        }
        while (queue.length > 0) {
            const current = queue.shift()!;
            if (visited.has(current.ciId) || current.depth > maxDepth) {
                continue;
            }
            visited.add(current.ciId);
            const ci = ciLookup.get(current.ciId);
            if (!ci)
                continue;
            result.push({
                ci,
                depth: current.depth,
                direction: 'upstream',
                relationship: current.rel,
                parentId: current.parentId
            });
            if (current.depth < maxDepth) {
                const nextRelationships = relationships.filter(r => r.targetCIId === current.ciId);
                for (const rel of nextRelationships) {
                    if (!visited.has(rel.sourceCIId)) {
                        queue.push({
                            ciId: rel.sourceCIId,
                            depth: current.depth + 1,
                            parentId: current.ciId,
                            rel
                        });
                    }
                }
            }
        }
        return result;
    }
    public traverseDownstream(rootCIId: string, relationships: ICIRelationship[], ciLookup: Map<string, IConfigurationItem>, maxDepth: number = 2): ICIGraphNode[] {
        const visited = new Set<string>();
        const result: ICIGraphNode[] = [];
        const queue: Array<{
            ciId: string;
            depth: number;
            parentId?: string;
            rel?: ICIRelationship;
        }> = [];
        const initialRelationships = relationships.filter(r => r.sourceCIId === rootCIId);
        for (const rel of initialRelationships) {
            queue.push({ ciId: rel.targetCIId, depth: 1, parentId: rootCIId, rel });
        }
        while (queue.length > 0) {
            const current = queue.shift()!;
            if (visited.has(current.ciId) || current.depth > maxDepth) {
                continue;
            }
            visited.add(current.ciId);
            const ci = ciLookup.get(current.ciId);
            if (!ci)
                continue;
            result.push({
                ci,
                depth: current.depth,
                direction: 'downstream',
                relationship: current.rel,
                parentId: current.parentId
            });
            if (current.depth < maxDepth) {
                const nextRelationships = relationships.filter(r => r.sourceCIId === current.ciId);
                for (const rel of nextRelationships) {
                    if (!visited.has(rel.targetCIId)) {
                        queue.push({
                            ciId: rel.targetCIId,
                            depth: current.depth + 1,
                            parentId: current.ciId,
                            rel
                        });
                    }
                }
            }
        }
        return result;
    }
    public buildGraph(rootCIId: string, rootCI: IConfigurationItem, relationships: ICIRelationship[], ciLookup: Map<string, IConfigurationItem>, maxDepth: number = 2): IGraphTraversalResult {
        const upstream = this.traverseUpstream(rootCIId, relationships, ciLookup, maxDepth);
        const downstream = this.traverseDownstream(rootCIId, relationships, ciLookup, maxDepth);
        const nodes: ICIGraphNode[] = [
            {
                ci: rootCI,
                depth: 0,
                direction: 'downstream'
            },
            ...upstream,
            ...downstream
        ];
        const edges: Array<{
            sourceId: string;
            targetId: string;
            relationship: ICIRelationship;
        }> = [];
        for (const node of [...upstream, ...downstream]) {
            if (node.relationship) {
                edges.push({
                    sourceId: node.relationship.sourceCIId,
                    targetId: node.relationship.targetCIId,
                    relationship: node.relationship
                });
            }
        }
        return { nodes, edges };
    }
    public static getRelationshipLabel(type: RelationshipType): string {
        switch (type) {
            case RelationshipType.DependsOn:
                return strings.RelDependsOn;
            case RelationshipType.HostedOn:
                return strings.RelHostedOn;
            case RelationshipType.ConnectsTo:
                return strings.RelConnectsTo;
            default:
                return strings.RelRelatesTo;
        }
    }
    public static getRelationshipIcon(type: RelationshipType): string {
        switch (type) {
            case RelationshipType.DependsOn:
                return 'DependencyAdd';
            case RelationshipType.HostedOn:
                return 'Server';
            case RelationshipType.ConnectsTo:
                return 'PlugConnected';
            default:
                return 'Link';
        }
    }
    public findImpactedCIs(rootCIId: string, relationships: ICIRelationship[], ciLookup: Map<string, IConfigurationItem>, maxDepth: number = 2): IConfigurationItem[] {
        const upstream = this.traverseUpstream(rootCIId, relationships, ciLookup, maxDepth);
        return upstream.map(node => node.ci);
    }
    public findDependencies(rootCIId: string, relationships: ICIRelationship[], ciLookup: Map<string, IConfigurationItem>, maxDepth: number = 2): IConfigurationItem[] {
        const downstream = this.traverseDownstream(rootCIId, relationships, ciLookup, maxDepth);
        return downstream.map(node => node.ci);
    }
    public findPath(startCIId: string, endCIId: string, relationships: ICIRelationship[], ciLookup: Map<string, IConfigurationItem>): ICIRelationship[] | null {
        if (startCIId === endCIId)
            return [];
        const visited = new Set<string>();
        const queue: Array<{
            ciId: string;
            path: ICIRelationship[];
        }> = [
            { ciId: startCIId, path: [] }
        ];
        while (queue.length > 0) {
            const current = queue.shift()!;
            if (visited.has(current.ciId))
                continue;
            visited.add(current.ciId);
            const relatedRelationships = relationships.filter(r => r.sourceCIId === current.ciId || r.targetCIId === current.ciId);
            for (const rel of relatedRelationships) {
                const nextCIId = rel.sourceCIId === current.ciId ? rel.targetCIId : rel.sourceCIId;
                if (nextCIId === endCIId) {
                    return [...current.path, rel];
                }
                if (!visited.has(nextCIId)) {
                    queue.push({
                        ciId: nextCIId,
                        path: [...current.path, rel]
                    });
                }
            }
        }
        return null;
    }
}
export const ciRelationshipTraverser = new CIRelationshipTraverser();
export function expandRelationships(graph: IGraphTraversalResult): {
    upstream: ICIRelationshipExpanded[];
    downstream: ICIRelationshipExpanded[];
} {
    const upstream: ICIRelationshipExpanded[] = graph.nodes
        .filter(n => n.direction === 'upstream' && n.relationship)
        .map(n => ({
        relationship: n.relationship!,
        ci: n.ci
    }));
    const downstream: ICIRelationshipExpanded[] = graph.nodes
        .filter(n => n.direction === 'downstream' && n.relationship)
        .map(n => ({
        relationship: n.relationship!,
        ci: n.ci
    }));
    return { upstream, downstream };
}

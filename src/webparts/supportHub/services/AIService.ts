import { ITicket, TicketStatus } from "../data/models";
import { IDataProvider } from "../data/providers/IDataProvider";
import { Logger } from "../utils/Logger";
import * as strings from "SupportHubWebPartStrings";
export interface ISimilarIncidentMatch {
    ticket: ITicket;
    similarityScore: number;
    hitReasons: string[];
}
export class AIService {
    private static instance: AIService;
    private constructor() { }
    public static getInstance(): AIService {
        if (!AIService.instance) {
            AIService.instance = new AIService();
        }
        return AIService.instance;
    }
    public async findSimilarIncidents(targetTicket: ITicket, dataProvider: IDataProvider): Promise<ISimilarIncidentMatch[]> {
        if (!targetTicket.subject && !targetTicket.description)
            return [];
        try {
            const result = await dataProvider.getTickets({
                status: [TicketStatus.Resolved, TicketStatus.Closed],
            }, { pageSize: 100 });
            if (!result.success || !result.data)
                return [];
            const candidates = result.data.items.filter((t) => t.id !== targetTicket.id);
            const matches: ISimilarIncidentMatch[] = [];
            const targetTokens = this.tokenize(targetTicket.subject + " " + targetTicket.description);
            for (const candidate of candidates) {
                const candidateTokens = this.tokenize(candidate.subject + " " + candidate.description);
                const score = this.calculateJaccardSimilarity(targetTokens, candidateTokens);
                if (score > 0.1) {
                    matches.push({
                        ticket: candidate,
                        similarityScore: score,
                        hitReasons: this.getCommonTerms(targetTokens, candidateTokens),
                    });
                }
            }
            return matches
                .sort((a, b) => b.similarityScore - a.similarityScore)
                .slice(0, 5);
        }
        catch (error) {
            Logger.error(strings.AIServiceJobFailed, error);
            return [];
        }
    }
    private tokenize(text: string): Set<string> {
        if (!text)
            return new Set();
        return new Set(text
            .toLowerCase()
            .replace(/[^\w\s]/g, "")
            .split(/\s+/)
            .filter((w) => w.length > 3)
            .filter((w) => !this.STOP_WORDS.has(w)));
    }
    private calculateJaccardSimilarity(a: Set<string>, b: Set<string>): number {
        if (a.size === 0 || b.size === 0)
            return 0;
        let intersectionSize = 0;
        a.forEach((val) => {
            if (b.has(val))
                intersectionSize++;
        });
        const unionSize = a.size + b.size - intersectionSize;
        return intersectionSize / unionSize;
    }
    private getCommonTerms(a: Set<string>, b: Set<string>): string[] {
        const common: string[] = [];
        a.forEach((val) => {
            if (b.has(val))
                common.push(val);
        });
        return common.slice(0, 3);
    }
    private STOP_WORDS = new Set([
        "and",
        "the",
        "is",
        "in",
        "at",
        "of",
        "on",
        "for",
        "to",
        "it",
        "this",
        "that",
        "with",
        "from",
        "by",
        "an",
        "be",
        "or",
        "are",
        "was",
        "not",
        "but",
        "what",
        "how",
        "help",
        "please",
        "issue",
        "problem",
        "error",
        "when",
        "failed",
        "not",
        "working",
        "does",
        "did",
        "have",
        "has",
        "had",
        "do",
        "can",
        "could",
        "would",
    ]);
}

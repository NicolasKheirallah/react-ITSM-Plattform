import { IRiskAssessmentQuestion } from "./models";
export const RiskConfiguration: IRiskAssessmentQuestion[] = [
    {
        id: "q1",
        text: "How many users will be affected?",
        category: "impact",
        weight: 2,
        options: [
            { text: "< 10", value: 1 },
            { text: "10 - 50", value: 2 },
            { text: "50 - 100", value: 3 },
            { text: "> 100", value: 5 },
        ],
    },
    {
        id: "q2",
        text: "Can the change be backed out easily?",
        category: "impact",
        weight: 3,
        options: [
            { text: "Yes, automated", value: 1 },
            { text: "Yes, manual", value: 2 },
            { text: "Difficult", value: 4 },
            { text: "No backout plan", value: 5 },
        ],
    },
    {
        id: "q3",
        text: "Is this a new technology or service?",
        category: "complexity",
        weight: 2,
        options: [
            { text: "Existing, well known", value: 1 },
            { text: "Existing, some changes", value: 2 },
            { text: "New to team", value: 4 },
            { text: "New to organization", value: 5 },
        ],
    },
    {
        id: "q4",
        text: "Has this been tested in a lower environment?",
        category: "probability",
        weight: 3,
        options: [
            { text: "Yes, full regression", value: 1 },
            { text: "Yes, unit tests", value: 2 },
            { text: "Partially", value: 4 },
            { text: "No", value: 5 },
        ],
    },
    {
        id: "q5",
        text: "Is there a maintenance window required?",
        category: "complexity",
        weight: 1,
        options: [
            { text: "No downtime", value: 1 },
            { text: "< 1 hour", value: 2 },
            { text: "1 - 4 hours", value: 3 },
            { text: "> 4 hours", value: 5 },
        ],
    },
];

export const downloadCSV = (data: any[], filename: string) => {
    if (!data || !data.length)
        return;
    const headers = Object.keys(data[0]);
    const csvContent = [
        headers.join(","),
        ...data.map((row) => headers
            .map((header) => {
            const value = row[header];
            const escaped = ("" + (value || "")).replace(/"/g, '""');
            return `"${escaped}"`;
        })
            .join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};
export const parseCSV = (file: File): Promise<any[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            if (!text)
                return resolve([]);
            const lines = text.split("\n").filter((l) => l.trim());
            if (lines.length < 2)
                return resolve([]);
            const headers = lines[0]
                .split(",")
                .map((h) => h.trim().replace(/^"|"$/g, ""));
            const result = lines.slice(1).map((line) => {
                const regex = /(?:^|,)(?:"([^"]*(?:""[^"]*)*)"|([^",]*))/g;
                const values: string[] = [];
                let matches = null;
                while ((matches = regex.exec(line)) !== null) {
                    values.push(matches[1] ? matches[1].replace(/""/g, '"') : matches[2]);
                }
                const obj: any = {};
                headers.forEach((h, i) => {
                    obj[h] = values[i] || "";
                });
                return obj;
            });
            resolve(result);
        };
        reader.onerror = (e) => reject(e);
        reader.readAsText(file);
    });
};

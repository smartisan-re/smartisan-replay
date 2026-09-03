export type ContactType = {
	id: string;
	name: string;
	phone: string;
	isInBlackList: boolean;
};

export const contacts: ContactType[] = [
	{
		id: "400 626 5666",
		name: "锤子科技",
		phone: "400 626 5666",
		isInBlackList: false,
	},

	{
		id: "10086",
		name: "中国移动",
		phone: "10086",
		isInBlackList: true,
	},
];

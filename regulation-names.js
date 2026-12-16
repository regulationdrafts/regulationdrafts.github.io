// Drafts and Wheel use the same roster. Update nicknames here for both pages.
const regulationMembers = [
    { name: 'Andrew', nickname: 'Dilly Pop', color: '#559fff' },
    { name: 'Geoff', nickname: 'The Candy Man', color: '#ff983d' },
    { name: 'Gavin', nickname: 'Triggerman', color: '#6ec956' },
    { name: 'Nick', nickname: 'Babyface', color: '#ff5555' },
    { name: 'Eric', nickname: "Lil' Sketti", color: '#2ac7bd' }
];
const bakersName = 'Johnny Caviar';

const membersByName = new Map();
for (const member of regulationMembers) {
    membersByName.set(member.name.toLowerCase(), member);
    membersByName.set(member.nickname.toLowerCase(), member);
}

function regulationMember(value) {
    if (typeof value !== 'string') return;
    return membersByName.get(value.trim().toLowerCase().replaceAll('’', "'"));
}

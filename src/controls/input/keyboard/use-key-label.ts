import { useEffect, useState } from 'react'

type KeyboardLayout = ReadonlyMap<string, string>
type KeyboardNavigator = Navigator & {
	keyboard?: { getLayoutMap(): Promise<KeyboardLayout> }
}

export function useKeyLabel() {
	const [layout, setLayout] = useState<KeyboardLayout>()

	useEffect(() => {
		const { keyboard }: KeyboardNavigator = navigator
		keyboard?.getLayoutMap().then(setLayout)
	}, [])

	return (code: string) => layout?.get(code)?.toUpperCase() ?? code.replace(/^Key/, '')
}
